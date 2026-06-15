import { Response, NextFunction } from 'express';
import Category from '../models/Category.model';
import AppError from '../utils/AppError';
import catchAsync from '../utils/catchAsync';
import { sendSuccess } from '../utils/apiResponse';
import { AuthRequest } from '../middleware/auth.middleware';

export const getCategories = catchAsync(async (req: AuthRequest, res: Response) => {
  const { type } = req.query;
  const filter: any = { user: req.user!._id, isActive: true };
  if (type) filter.type = type;
  const categories = await Category.find(filter).sort({ isDefault: -1, name: 1 });
  sendSuccess(res, { data: { categories } });
});

export const createCategory = catchAsync(async (req: AuthRequest, res: Response) => {
  const { name, type, icon, color, parentCategory } = req.body;
  const category = await Category.create({
    user: req.user!._id, name, type, icon, color, parentCategory,
  });
  sendSuccess(res, { statusCode: 201, message: 'Category created.', data: { category } });
});

export const updateCategory = catchAsync(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const category = await Category.findOne({ _id: req.params.id, user: req.user!._id });
  if (!category) return next(new AppError('Category not found.', 404));

  const updated = await Category.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  sendSuccess(res, { message: 'Category updated.', data: { category: updated } });
});

export const deleteCategory = catchAsync(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const category = await Category.findOne({ _id: req.params.id, user: req.user!._id });
  if (!category) return next(new AppError('Category not found.', 404));
  if (category.isDefault) return next(new AppError('Cannot delete default categories.', 400));

  category.isActive = false;
  await category.save();
  sendSuccess(res, { message: 'Category deleted.' });
});
