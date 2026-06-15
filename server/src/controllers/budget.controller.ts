import { Response, NextFunction } from 'express';
import Budget from '../models/Budget.model';
import Transaction from '../models/Transaction.model';
import AppError from '../utils/AppError';
import catchAsync from '../utils/catchAsync';
import { sendSuccess } from '../utils/apiResponse';
import { AuthRequest } from '../middleware/auth.middleware';

export const getBudgets = catchAsync(async (req: AuthRequest, res: Response) => {
  const budgets = await Budget.find({ user: req.user!._id, isActive: true })
    .populate('category', 'name icon color type')
    .sort({ createdAt: -1 });

  // Attach live spent amount
  const enriched = await Promise.all(
    budgets.map(async (b) => {
      const spent = await Transaction.aggregate([
        {
          $match: {
            user: req.user!._id,
            category: b.category,
            type: 'expense',
            status: 'completed',
            date: {
              $gte: b.startDate,
              ...(b.endDate && { $lte: b.endDate }),
            },
          },
        },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]);

      const spentAmount = spent[0]?.total || 0;
      const percentage = b.amount > 0 ? Math.min((spentAmount / b.amount) * 100, 100) : 0;

      return {
        ...b.toObject(),
        spentAmount,
        remainingAmount: Math.max(b.amount - spentAmount, 0),
        percentage: parseFloat(percentage.toFixed(1)),
        isOverBudget: spentAmount > b.amount,
        isNearLimit: percentage >= b.alertThreshold,
      };
    })
  );

  sendSuccess(res, { data: { budgets: enriched } });
});

export const createBudget = catchAsync(async (req: AuthRequest, res: Response) => {
  const budget = await Budget.create({ ...req.body, user: req.user!._id });
  sendSuccess(res, { statusCode: 201, message: 'Budget created.', data: { budget } });
});

export const updateBudget = catchAsync(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const budget = await Budget.findOne({ _id: req.params.id, user: req.user!._id });
  if (!budget) return next(new AppError('Budget not found.', 404));
  const updated = await Budget.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  sendSuccess(res, { message: 'Budget updated.', data: { budget: updated } });
});

export const deleteBudget = catchAsync(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const budget = await Budget.findOne({ _id: req.params.id, user: req.user!._id });
  if (!budget) return next(new AppError('Budget not found.', 404));
  budget.isActive = false;
  await budget.save();
  sendSuccess(res, { message: 'Budget removed.' });
});
