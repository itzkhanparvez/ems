import { Response, NextFunction } from 'express';
import PaymentMethod from '../models/PaymentMethod.model';
import AppError from '../utils/AppError';
import catchAsync from '../utils/catchAsync';
import { sendSuccess } from '../utils/apiResponse';
import { AuthRequest } from '../middleware/auth.middleware';

// GET /api/payment-methods
export const getPaymentMethods = catchAsync(async (req: AuthRequest, res: Response) => {
  const methods = await PaymentMethod.find({
    user: req.user!._id,
    isActive: true,
  }).sort({ isDefault: -1, createdAt: 1 });

  sendSuccess(res, { data: { paymentMethods: methods } });
});

// GET /api/payment-methods/:id
export const getPaymentMethod = catchAsync(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const method = await PaymentMethod.findOne({ _id: req.params.id, user: req.user!._id });
  if (!method) return next(new AppError('Payment method not found.', 404));
  sendSuccess(res, { data: { paymentMethod: method } });
});

// POST /api/payment-methods
export const createPaymentMethod = catchAsync(async (req: AuthRequest, res: Response) => {
  const { name, type, icon, color, accountNumber, balance, currency, charges, isDefault, notes } = req.body;

  // If setting as default, unset others
  if (isDefault) {
    await PaymentMethod.updateMany({ user: req.user!._id }, { isDefault: false });
  }

  const method = await PaymentMethod.create({
    user: req.user!._id,
    name,
    type,
    icon,
    color,
    accountNumber,
    balance: balance || 0,
    initialBalance: balance || 0,
    currency: currency || 'BDT',
    charges: charges || [],
    isDefault: isDefault || false,
    notes,
  });

  sendSuccess(res, { statusCode: 201, message: 'Payment method created.', data: { paymentMethod: method } });
});

// PATCH /api/payment-methods/:id
export const updatePaymentMethod = catchAsync(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const method = await PaymentMethod.findOne({ _id: req.params.id, user: req.user!._id });
  if (!method) return next(new AppError('Payment method not found.', 404));

  if (req.body.isDefault) {
    await PaymentMethod.updateMany({ user: req.user!._id, _id: { $ne: req.params.id } }, { isDefault: false });
  }

  const updated = await PaymentMethod.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  sendSuccess(res, { message: 'Payment method updated.', data: { paymentMethod: updated } });
});

// DELETE /api/payment-methods/:id (soft delete)
export const deletePaymentMethod = catchAsync(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const method = await PaymentMethod.findOne({ _id: req.params.id, user: req.user!._id });
  if (!method) return next(new AppError('Payment method not found.', 404));

  method.isActive = false;
  await method.save();

  sendSuccess(res, { message: 'Payment method deactivated.' });
});

// POST /api/payment-methods/:id/charges
export const addCharge = catchAsync(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const method = await PaymentMethod.findOne({ _id: req.params.id, user: req.user!._id });
  if (!method) return next(new AppError('Payment method not found.', 404));

  method.charges.push(req.body);
  await method.save();

  sendSuccess(res, { message: 'Charge added.', data: { paymentMethod: method } });
});

// DELETE /api/payment-methods/:id/charges/:chargeId
export const removeCharge = catchAsync(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const method = await PaymentMethod.findOne({ _id: req.params.id, user: req.user!._id });
  if (!method) return next(new AppError('Payment method not found.', 404));

  method.charges = method.charges.filter((c) => c._id?.toString() !== req.params.chargeId);
  await method.save();

  sendSuccess(res, { message: 'Charge removed.', data: { paymentMethod: method } });
});
