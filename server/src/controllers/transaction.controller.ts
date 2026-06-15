import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import Transaction from '../models/Transaction.model';
import PaymentMethod from '../models/PaymentMethod.model';
import Budget from '../models/Budget.model';
import AppError from '../utils/AppError';
import catchAsync from '../utils/catchAsync';
import { sendSuccess } from '../utils/apiResponse';
import { AuthRequest } from '../middleware/auth.middleware';

// ─────────────────────────────────────────────
// Helper: calculate charge amount
// ─────────────────────────────────────────────
const calculateCharge = (
  amount: number,
  chargeType: 'percentage' | 'fixed',
  chargeValue: number,
  minAmount?: number,
  maxAmount?: number
): number => {
  let charge = chargeType === 'percentage' ? (amount * chargeValue) / 100 : chargeValue;
  if (minAmount !== undefined) charge = Math.max(charge, minAmount);
  if (maxAmount !== undefined) charge = Math.min(charge, maxAmount);
  return parseFloat(charge.toFixed(2));
};

// ─────────────────────────────────────────────
// Helper: update budget spent
// ─────────────────────────────────────────────
const updateBudgetSpent = async (
  userId: string,
  categoryId: string,
  amount: number,
  date: Date
) => {
  const budget = await Budget.findOne({
    user: userId,
    category: categoryId,
    isActive: true,
    startDate: { $lte: date },
    $or: [{ endDate: { $gte: date } }, { endDate: null }],
  });
  if (budget) {
    budget.spentAmount += amount;
    await budget.save();
  }
};

// ─────────────────────────────────────────────
// GET /api/transactions
// ─────────────────────────────────────────────
export const getTransactions = catchAsync(async (req: AuthRequest, res: Response) => {
  const {
    page = 1,
    limit = 20,
    type,
    paymentMethod,
    category,
    startDate,
    endDate,
    minAmount,
    maxAmount,
    search,
    status,
    sortBy = 'date',
    sortOrder = 'desc',
  } = req.query;

  const filter: any = { user: req.user!._id };

  if (type) filter.type = type;
  if (paymentMethod) filter.paymentMethod = paymentMethod;
  if (category) filter.category = category;
  if (status) filter.status = status;
  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = new Date(startDate as string);
    if (endDate) filter.date.$lte = new Date(endDate as string);
  }
  if (minAmount || maxAmount) {
    filter.amount = {};
    if (minAmount) filter.amount.$gte = Number(minAmount);
    if (maxAmount) filter.amount.$lte = Number(maxAmount);
  }
  if (search) {
    filter.$or = [
      { description: { $regex: search, $options: 'i' } },
      { tags: { $in: [new RegExp(search as string, 'i')] } },
    ];
  }

  const skip = (Number(page) - 1) * Number(limit);
  const sort: any = { [sortBy as string]: sortOrder === 'asc' ? 1 : -1 };

  const [transactions, total] = await Promise.all([
    Transaction.find(filter)
      .populate('category', 'name icon color type')
      .populate('paymentMethod', 'name type icon color')
      .populate('toPaymentMethod', 'name type icon color')
      .sort(sort)
      .skip(skip)
      .limit(Number(limit)),
    Transaction.countDocuments(filter),
  ]);

  sendSuccess(res, {
    data: { transactions },
    meta: {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / Number(limit)),
    },
  });
});

// ─────────────────────────────────────────────
// GET /api/transactions/:id
// ─────────────────────────────────────────────
export const getTransaction = catchAsync(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const transaction = await Transaction.findOne({ _id: req.params.id, user: req.user!._id })
    .populate('category', 'name icon color type')
    .populate('paymentMethod', 'name type icon color currency')
    .populate('toPaymentMethod', 'name type icon color currency');

  if (!transaction) return next(new AppError('Transaction not found.', 404));
  sendSuccess(res, { data: { transaction } });
});

// ─────────────────────────────────────────────
// POST /api/transactions  (Income / Expense)
// ─────────────────────────────────────────────
export const createTransaction = catchAsync(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const {
      type, amount, category, paymentMethod: paymentMethodId,
      description, notes, date, tags, status, reference, location,
    } = req.body;

    if (type === 'transfer') {
      return next(new AppError('Use /api/transactions/transfer for transfers.', 400));
    }

    // Verify payment method belongs to user
    const method = await PaymentMethod.findOne({
      _id: paymentMethodId, user: req.user!._id, isActive: true,
    }).session(session);

    if (!method) return next(new AppError('Payment method not found.', 404));

    const txDate = date ? new Date(date) : new Date();

    // Update balance
    if (status !== 'pending') {
      if (type === 'income') {
        method.balance += Number(amount);
      } else {
        method.balance -= Number(amount);
      }
      await method.save({ session });
    }

    const transaction = await Transaction.create(
      [{
        user: req.user!._id,
        type,
        amount: Number(amount),
        netAmount: Number(amount),
        category,
        paymentMethod: paymentMethodId,
        description,
        notes,
        date: txDate,
        tags,
        status: status || 'completed',
        reference,
        location,
        currency: method.currency,
      }],
      { session }
    );

    // Update budget if expense
    if (type === 'expense' && category && status !== 'pending') {
      await updateBudgetSpent(req.user!._id.toString(), category, Number(amount), txDate);
    }

    await session.commitTransaction();

    const populated = await Transaction.findById(transaction[0]._id)
      .populate('category', 'name icon color type')
      .populate('paymentMethod', 'name type icon color');

    sendSuccess(res, { statusCode: 201, message: 'Transaction created.', data: { transaction: populated } });
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
});

// ─────────────────────────────────────────────
// POST /api/transactions/transfer
// ─────────────────────────────────────────────
export const createTransfer = catchAsync(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const {
      fromMethodId, toMethodId, amount, chargeId,
      description, notes, date, tags, reference,
    } = req.body;

    if (fromMethodId === toMethodId) {
      return next(new AppError('Source and destination cannot be the same.', 400));
    }

    const [fromMethod, toMethod] = await Promise.all([
      PaymentMethod.findOne({ _id: fromMethodId, user: req.user!._id, isActive: true }).session(session),
      PaymentMethod.findOne({ _id: toMethodId, user: req.user!._id, isActive: true }).session(session),
    ]);

    if (!fromMethod) return next(new AppError('Source payment method not found.', 404));
    if (!toMethod) return next(new AppError('Destination payment method not found.', 404));

    const transferAmount = Number(amount);
    let chargeApplied;
    let chargeAmount = 0;

    // Apply charge if selected
    if (chargeId) {
      const charge = fromMethod.charges.find((c) => c._id?.toString() === chargeId);
      if (charge) {
        chargeAmount = calculateCharge(
          transferAmount, charge.type, charge.value, charge.minAmount, charge.maxAmount
        );
        chargeApplied = {
          chargeName: charge.name,
          chargeType: charge.type,
          chargeValue: charge.value,
          chargeAmount,
        };
      }
    }

    const netAmount = transferAmount - chargeAmount;

    if (fromMethod.balance < transferAmount + chargeAmount) {
      return next(new AppError(`Insufficient balance in ${fromMethod.name}.`, 400));
    }

    // Update balances
    fromMethod.balance -= (transferAmount + chargeAmount);
    toMethod.balance += netAmount;

    await Promise.all([
      fromMethod.save({ session }),
      toMethod.save({ session }),
    ]);

    const txDate = date ? new Date(date) : new Date();

    const transaction = await Transaction.create(
      [{
        user: req.user!._id,
        type: 'transfer',
        amount: transferAmount,
        netAmount,
        paymentMethod: fromMethodId,
        toPaymentMethod: toMethodId,
        chargeApplied,
        description: description || `Transfer: ${fromMethod.name} → ${toMethod.name}`,
        notes,
        date: txDate,
        tags,
        status: 'completed',
        reference,
        currency: fromMethod.currency,
      }],
      { session }
    );

    await session.commitTransaction();

    const populated = await Transaction.findById(transaction[0]._id)
      .populate('paymentMethod', 'name type icon color')
      .populate('toPaymentMethod', 'name type icon color');

    sendSuccess(res, { statusCode: 201, message: 'Transfer completed.', data: { transaction: populated } });
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
});

// ─────────────────────────────────────────────
// PATCH /api/transactions/:id
// ─────────────────────────────────────────────
export const updateTransaction = catchAsync(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const transaction = await Transaction.findOne({ _id: req.params.id, user: req.user!._id });
  if (!transaction) return next(new AppError('Transaction not found.', 404));

  const { description, notes, tags, date, category, reference, location } = req.body;

  const updated = await Transaction.findByIdAndUpdate(
    req.params.id,
    { description, notes, tags, date, category, reference, location },
    { new: true, runValidators: true }
  )
    .populate('category', 'name icon color type')
    .populate('paymentMethod', 'name type icon color')
    .populate('toPaymentMethod', 'name type icon color');

  sendSuccess(res, { message: 'Transaction updated.', data: { transaction: updated } });
});

// ─────────────────────────────────────────────
// DELETE /api/transactions/:id
// ─────────────────────────────────────────────
export const deleteTransaction = catchAsync(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const transaction = await Transaction.findOne({
      _id: req.params.id,
      user: req.user!._id,
    }).session(session);

    if (!transaction) return next(new AppError('Transaction not found.', 404));

    if (transaction.status === 'completed') {
      const method = await PaymentMethod.findById(transaction.paymentMethod).session(session);
      if (method) {
        if (transaction.type === 'income') method.balance -= transaction.amount;
        else if (transaction.type === 'expense') method.balance += transaction.amount;
        else if (transaction.type === 'loan_disbursement') {
          // Reverse the loan disbursement
          if (transaction.description?.includes('Borrowed from')) {
            method.balance -= transaction.amount; // borrowed = we received money, so reverse subtracts
          } else {
            method.balance += transaction.amount; // lent = we gave money, so reverse adds back
          }
        }
        else if (transaction.type === 'loan_repayment') {
          // Reverse the loan repayment
          method.balance -= transaction.amount; // repayment went into/out of wallet, reverse subtracts
        }
        else if (transaction.type === 'transfer') {
          method.balance += transaction.amount + (transaction.chargeApplied?.chargeAmount || 0);
          if (transaction.toPaymentMethod) {
            const toMethod = await PaymentMethod.findById(transaction.toPaymentMethod).session(session);
            if (toMethod) {
              toMethod.balance -= transaction.netAmount;
              await toMethod.save({ session });
            }
          }
        }
        await method.save({ session });
      }
    }

    await Transaction.findByIdAndDelete(req.params.id).session(session);
    await session.commitTransaction();

    sendSuccess(res, { message: 'Transaction deleted.' });
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
});

// ─────────────────────────────────────────────
// GET /api/transactions/summary
// ─────────────────────────────────────────────
export const getSummary = catchAsync(async (req: AuthRequest, res: Response) => {
  const { startDate, endDate, period = 'month' } = req.query;

  let start: Date, end: Date;
  const now = new Date();

  if (startDate && endDate) {
    start = new Date(startDate as string);
    end = new Date(endDate as string);
  } else {
    if (period === 'week') {
      start = new Date(now.setDate(now.getDate() - 7));
    } else if (period === 'year') {
      start = new Date(now.getFullYear(), 0, 1);
    } else {
      start = new Date(now.getFullYear(), now.getMonth(), 1);
    }
    end = new Date();
  }

  const summary = await Transaction.aggregate([
    {
      $match: {
        user: req.user!._id,
        status: 'completed',
        date: { $gte: start, $lte: end },
      },
    },
    {
      $group: {
        _id: '$type',
        total: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
  ]);

  const result = { income: 0, expense: 0, transfer: 0, count: { income: 0, expense: 0, transfer: 0 } };
  summary.forEach((s) => {
    result[s._id as keyof typeof result] = s.total;
    (result.count as any)[s._id] = s.count;
  });

  const netBalance = result.income - result.expense;

  // Monthly trend (last 6 months)
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);

  const trend = await Transaction.aggregate([
    {
      $match: {
        user: req.user!._id,
        status: 'completed',
        type: { $in: ['income', 'expense'] },
        date: { $gte: sixMonthsAgo },
      },
    },
    {
      $group: {
        _id: {
          year: { $year: '$date' },
          month: { $month: '$date' },
          type: '$type',
        },
        total: { $sum: '$amount' },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
  ]);

  sendSuccess(res, { data: { summary: { ...result, netBalance }, trend, period: { start, end } } });
});
