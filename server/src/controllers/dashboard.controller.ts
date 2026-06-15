import { Response } from 'express';
import mongoose from 'mongoose';
import Transaction from '../models/Transaction.model';
import PaymentMethod from '../models/PaymentMethod.model';
import Loan from '../models/Loan.model';
import Budget from '../models/Budget.model';
import catchAsync from '../utils/catchAsync';
import { sendSuccess } from '../utils/apiResponse';
import { AuthRequest } from '../middleware/auth.middleware';

export const getDashboard = catchAsync(async (req: AuthRequest, res: Response) => {
  const userId = req.user!._id;
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

  const [
    paymentMethods,
    monthlySummary,
    recentTransactions,
    loanSummary,
    budgetAlerts,
    monthlyTrend,
    categoryBreakdown,
  ] = await Promise.all([
    // Total balance per method
    PaymentMethod.find({ user: userId, isActive: true }).select('name type icon color balance currency'),

    // This month income / expense
    Transaction.aggregate([
      {
        $match: {
          user: userId,
          status: 'completed',
          type: { $in: ['income', 'expense'] },
          date: { $gte: monthStart, $lte: monthEnd },
        },
      },
      { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),

    // Last 10 transactions
    Transaction.find({ user: userId })
      .populate('category', 'name icon color')
      .populate('paymentMethod', 'name icon')
      .sort({ date: -1 })
      .limit(10),

    // Active loans
    Loan.aggregate([
      { $match: { user: userId, status: { $in: ['active', 'partially_paid', 'overdue'] } } },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$remainingAmount' },
          count: { $sum: 1 },
        },
      },
    ]),

    // Budget alerts (near or over limit)
    Budget.find({ user: userId, isActive: true })
      .populate('category', 'name icon color')
      .limit(5),

    // 6-month trend
    Transaction.aggregate([
      {
        $match: {
          user: userId,
          status: 'completed',
          type: { $in: ['income', 'expense'] },
          date: { $gte: new Date(now.getFullYear(), now.getMonth() - 5, 1) },
        },
      },
      {
        $group: {
          _id: { year: { $year: '$date' }, month: { $month: '$date' }, type: '$type' },
          total: { $sum: '$amount' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),

    // Top expense categories this month
    Transaction.aggregate([
      {
        $match: {
          user: userId,
          type: 'expense',
          status: 'completed',
          date: { $gte: monthStart, $lte: monthEnd },
          category: { $exists: true },
        },
      },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
      { $limit: 6 },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: '$category' },
    ]),
  ]);

  // Total net worth
  const totalBalance = paymentMethods.reduce((sum, m) => sum + m.balance, 0);
  const income = monthlySummary.find((s) => s._id === 'income')?.total || 0;
  const expense = monthlySummary.find((s) => s._id === 'expense')?.total || 0;

  sendSuccess(res, {
    data: {
      overview: {
        totalBalance,
        monthlyIncome: income,
        monthlyExpense: expense,
        monthlySavings: income - expense,
        savingsRate: income > 0 ? parseFloat(((income - expense) / income * 100).toFixed(1)) : 0,
      },
      paymentMethods,
      recentTransactions,
      loans: {
        borrowed: loanSummary.find((s) => s._id === 'borrowed') || { total: 0, count: 0 },
        lent: loanSummary.find((s) => s._id === 'lent') || { total: 0, count: 0 },
      },
      monthlyTrend,
      categoryBreakdown,
      budgetAlerts,
    },
  });
});
