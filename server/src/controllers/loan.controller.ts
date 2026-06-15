import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import Loan from '../models/Loan.model';
import PaymentMethod from '../models/PaymentMethod.model';
import Transaction from '../models/Transaction.model';
import AppError from '../utils/AppError';
import catchAsync from '../utils/catchAsync';
import { sendSuccess } from '../utils/apiResponse';
import { AuthRequest } from '../middleware/auth.middleware';

// GET /api/loans
export const getLoans = catchAsync(async (req: AuthRequest, res: Response) => {
  const { type, status, page = 1, limit = 20 } = req.query;
  const filter: any = { user: req.user!._id };
  if (type) filter.type = type;
  if (status) filter.status = status;

  const skip = (Number(page) - 1) * Number(limit);
  const [loans, total] = await Promise.all([
    Loan.find(filter)
      .populate('paymentMethod', 'name type icon color')
      .sort({ loanDate: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Loan.countDocuments(filter),
  ]);

  sendSuccess(res, {
    data: { loans },
    meta: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
  });
});

// GET /api/loans/:id
export const getLoan = catchAsync(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const loan = await Loan.findOne({ _id: req.params.id, user: req.user!._id })
    .populate('paymentMethod', 'name type icon color')
    .populate('payments.paymentMethod', 'name type icon');
  if (!loan) return next(new AppError('Loan not found.', 404));
  sendSuccess(res, { data: { loan } });
});

// POST /api/loans
export const createLoan = catchAsync(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const {
      type, personName, personContact, paymentMethod: methodId,
      principalAmount, interestRate, dueDate, description, notes, loanDate,
    } = req.body;

    const method = await PaymentMethod.findOne({
      _id: methodId, user: req.user!._id, isActive: true,
    }).session(session);

    if (!method) return next(new AppError('Payment method not found.', 404));

    const principal = Number(principalAmount);
    const rate = Number(interestRate) || 0;
    const totalAmount = principal + (principal * rate) / 100;

    // Update balance: borrowed = we receive money, lent = we give money
    if (type === 'borrowed') {
      method.balance += principal;
    } else {
      if (method.balance < principal) {
        return next(new AppError(`Insufficient balance in ${method.name}.`, 400));
      }
      method.balance -= principal;
    }
    await method.save({ session });

    const loan = await Loan.create(
      [{
        user: req.user!._id,
        type,
        personName,
        personContact,
        paymentMethod: methodId,
        principalAmount: principal,
        interestRate: rate,
        totalAmount,
        paidAmount: 0,
        remainingAmount: totalAmount,
        currency: method.currency,
        loanDate: loanDate ? new Date(loanDate) : new Date(),
        dueDate: dueDate ? new Date(dueDate) : undefined,
        description,
        notes,
      }],
      { session }
    );

    // Create a tracking transaction (loan types don't affect income/expense)
    await Transaction.create(
      [{
        user: req.user!._id,
        type: type === 'borrowed' ? 'loan_disbursement' : 'loan_disbursement',
        amount: principal,
        netAmount: principal,
        paymentMethod: methodId,
        description: `${type === 'borrowed' ? 'Borrowed from' : 'Lent to'} ${personName}`,
        date: loanDate ? new Date(loanDate) : new Date(),
        status: 'completed',
        currency: method.currency,
        notes: `Loan reference: ${loan[0]._id}`,
      }],
      { session }
    );

    await session.commitTransaction();
    sendSuccess(res, { statusCode: 201, message: 'Loan recorded.', data: { loan: loan[0] } });
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
});

// POST /api/loans/:id/payment
export const recordLoanPayment = catchAsync(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const loan = await Loan.findOne({ _id: req.params.id, user: req.user!._id }).session(session);
    if (!loan) return next(new AppError('Loan not found.', 404));
    if (loan.status === 'settled') return next(new AppError('This loan is already settled.', 400));

    const { amount, paymentMethodId, notes, date } = req.body;
    const payAmount = Number(amount);

    if (payAmount > loan.remainingAmount) {
      return next(new AppError(`Payment amount exceeds remaining balance of ${loan.remainingAmount}.`, 400));
    }

    const method = await PaymentMethod.findOne({
      _id: paymentMethodId, user: req.user!._id, isActive: true,
    }).session(session);
    if (!method) return next(new AppError('Payment method not found.', 404));

    // Update balances
    if (loan.type === 'borrowed') {
      // Paying back = money going out
      if (method.balance < payAmount) {
        return next(new AppError(`Insufficient balance in ${method.name}.`, 400));
      }
      method.balance -= payAmount;
    } else {
      // Receiving repayment = money coming in
      method.balance += payAmount;
    }
    await method.save({ session });

    // Record payment in loan
    loan.payments.push({
      amount: payAmount,
      paymentMethod: method._id,
      date: date ? new Date(date) : new Date(),
      notes,
    });
    loan.paidAmount += payAmount;
    await loan.save({ session });

    // Transaction record (loan repayments don't affect income/expense)
    const tx = await Transaction.create(
      [{
        user: req.user!._id,
        type: 'loan_repayment',
        amount: payAmount,
        netAmount: payAmount,
        paymentMethod: paymentMethodId,
        description: `${loan.type === 'borrowed' ? 'Repaid to' : 'Received from'} ${loan.personName}`,
        date: date ? new Date(date) : new Date(),
        status: 'completed',
        currency: method.currency,
        notes: `Loan payment - Ref: ${loan._id}`,
      }],
      { session }
    );

    await session.commitTransaction();
    sendSuccess(res, { message: 'Payment recorded.', data: { loan, transaction: tx[0] } });
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
});

// GET /api/loans/summary
export const getLoanSummary = catchAsync(async (req: AuthRequest, res: Response) => {
  const summary = await Loan.aggregate([
    { $match: { user: req.user!._id } },
    {
      $group: {
        _id: '$type',
        totalPrincipal: { $sum: '$principalAmount' },
        totalAmount: { $sum: '$totalAmount' },
        totalPaid: { $sum: '$paidAmount' },
        totalRemaining: { $sum: '$remainingAmount' },
        count: { $sum: 1 },
      },
    },
  ]);

  sendSuccess(res, { data: { summary } });
});

// PATCH /api/loans/:id
export const updateLoan = catchAsync(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const loan = await Loan.findOne({ _id: req.params.id, user: req.user!._id });
  if (!loan) return next(new AppError('Loan not found.', 404));

  const { personName, personContact, dueDate, notes, description } = req.body;
  const updated = await Loan.findByIdAndUpdate(
    req.params.id,
    { personName, personContact, dueDate, notes, description },
    { new: true, runValidators: true }
  ).populate('paymentMethod', 'name type icon color');

  sendSuccess(res, { message: 'Loan updated.', data: { loan: updated } });
});
