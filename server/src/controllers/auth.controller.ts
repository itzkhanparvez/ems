import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.model';
import Category from '../models/Category.model';
import AppError from '../utils/AppError';
import catchAsync from '../utils/catchAsync';
import { sendSuccess } from '../utils/apiResponse';
import { sendEmail, emailTemplates } from '../utils/email';
import { AuthRequest } from '../middleware/auth.middleware';

// ─────────────────────────────────────────────
// Token helpers
// ─────────────────────────────────────────────
const signAccessToken = (id: string): string =>
  jwt.sign({ id }, process.env.JWT_ACCESS_SECRET as string, {
    expiresIn: (process.env.JWT_ACCESS_EXPIRES_IN || '15m') as any,
  });

const signRefreshToken = (id: string): string =>
  jwt.sign({ id }, process.env.JWT_REFRESH_SECRET as string, {
    expiresIn: (process.env.JWT_REFRESH_EXPIRES_IN || '7d') as any,
  });

const sendTokens = (userId: string, statusCode: number, res: Response, message: string, userData: any) => {
  const accessToken = signAccessToken(userId);
  const refreshToken = signRefreshToken(userId);

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
  };

  res.cookie('accessToken', accessToken, {
    ...cookieOptions,
    maxAge: 15 * 60 * 1000, // 15m
  });
  res.cookie('refreshToken', refreshToken, {
    ...cookieOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7d
  });

  sendSuccess(res, {
    statusCode,
    message,
    data: { user: userData, accessToken },
  });

  return refreshToken;
};

// ─────────────────────────────────────────────
// Seed default categories for new user
// ─────────────────────────────────────────────
const seedDefaultCategories = async (userId: string) => {
  const defaults = [
    { name: 'Salary', type: 'income', icon: '💼', color: '#22c55e' },
    { name: 'Freelance', type: 'income', icon: '💻', color: '#06b6d4' },
    { name: 'Business', type: 'income', icon: '🏢', color: '#8b5cf6' },
    { name: 'Investment', type: 'income', icon: '📈', color: '#f59e0b' },
    { name: 'Gift', type: 'income', icon: '🎁', color: '#ec4899' },
    { name: 'Other Income', type: 'income', icon: '💰', color: '#10b981' },
    { name: 'Food & Dining', type: 'expense', icon: '🍽️', color: '#ef4444' },
    { name: 'Transportation', type: 'expense', icon: '🚗', color: '#f97316' },
    { name: 'Shopping', type: 'expense', icon: '🛍️', color: '#ec4899' },
    { name: 'Bills & Utilities', type: 'expense', icon: '⚡', color: '#eab308' },
    { name: 'Healthcare', type: 'expense', icon: '🏥', color: '#14b8a6' },
    { name: 'Education', type: 'expense', icon: '📚', color: '#6366f1' },
    { name: 'Entertainment', type: 'expense', icon: '🎬', color: '#8b5cf6' },
    { name: 'Rent / Housing', type: 'expense', icon: '🏠', color: '#64748b' },
    { name: 'Personal Care', type: 'expense', icon: '💆', color: '#f472b6' },
    { name: 'Groceries', type: 'expense', icon: '🛒', color: '#4ade80' },
    { name: 'Travel', type: 'expense', icon: '✈️', color: '#38bdf8' },
    { name: 'Other Expense', type: 'expense', icon: '💸', color: '#94a3b8' },
  ];

  const categories = defaults.map((c) => ({ ...c, user: userId, isDefault: true }));
  await Category.insertMany(categories, { ordered: false });
};

// ─────────────────────────────────────────────
// @route  POST /api/auth/register
// ─────────────────────────────────────────────
export const register = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const { name, email, password, currency, timezone } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return next(new AppError('An account with this email already exists.', 409));
  }

  const user = await User.create({ name, email, password, currency, timezone });

  // Seed default categories
  await seedDefaultCategories(user._id.toString());

  // Email verification
  const verifyToken = user.createEmailVerificationToken();
  await user.save({ validateBeforeSave: false });

  const verifyUrl = `${process.env.CLIENT_URL}/verify-email/${verifyToken}`;
  try {
    await sendEmail({
      to: user.email,
      subject: 'WealthWise - Verify Your Email',
      html: emailTemplates.verifyEmail(user.name, verifyUrl),
    });
  } catch {
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save({ validateBeforeSave: false });
  }

  const userData = { id: user._id, name: user.name, email: user.email, isEmailVerified: user.isEmailVerified };
  const refreshToken = sendTokens(user._id.toString(), 201, res, 'Account created successfully', userData);

  // Store refresh token
  await User.findByIdAndUpdate(user._id, { $push: { refreshTokens: refreshToken } });
});

// ─────────────────────────────────────────────
// @route  POST /api/auth/login
// ─────────────────────────────────────────────
export const login = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return next(new AppError('Please provide email and password.', 400));
  }

  const user = await User.findOne({ email }).select('+password +refreshTokens');
  if (!user || !(await user.comparePassword(password))) {
    return next(new AppError('Incorrect email or password.', 401));
  }

  if (!user.isActive) {
    return next(new AppError('Your account has been deactivated.', 403));
  }

  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  const userData = {
    id: user._id,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    currency: user.currency,
    isEmailVerified: user.isEmailVerified,
  };

  const refreshToken = sendTokens(user._id.toString(), 200, res, 'Login successful', userData);
  await User.findByIdAndUpdate(user._id, { $push: { refreshTokens: refreshToken } });
});

// ─────────────────────────────────────────────
// @route  POST /api/auth/refresh-token
// ─────────────────────────────────────────────
export const refreshToken = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const token = req.cookies?.refreshToken || req.body.refreshToken;

  if (!token) return next(new AppError('No refresh token provided.', 401));

  let decoded: any;
  try {
    decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET!);
  } catch {
    return next(new AppError('Invalid or expired refresh token.', 401));
  }

  const user = await User.findById(decoded.id).select('+refreshTokens');
  if (!user || !user.refreshTokens.includes(token)) {
    return next(new AppError('Refresh token is invalid or has been revoked.', 401));
  }

  // Rotate refresh token
  const newRefreshToken = signRefreshToken(user._id.toString());
  const newAccessToken = signAccessToken(user._id.toString());
  await User.findByIdAndUpdate(user._id, {
    $pull: { refreshTokens: token },
    $push: { refreshTokens: newRefreshToken },
  });

  res.cookie('accessToken', newAccessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 15 * 60 * 1000,
  });
  res.cookie('refreshToken', newRefreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  sendSuccess(res, { message: 'Token refreshed', data: { accessToken: newAccessToken } });
});

// ─────────────────────────────────────────────
// @route  POST /api/auth/logout
// ─────────────────────────────────────────────
export const logout = catchAsync(async (req: AuthRequest, res: Response) => {
  const token = req.cookies?.refreshToken || req.body.refreshToken;

  if (token && req.user) {
    await User.findByIdAndUpdate(req.user._id, { $pull: { refreshTokens: token } });
  }

  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');
  sendSuccess(res, { message: 'Logged out successfully' });
});

// ─────────────────────────────────────────────
// @route  GET /api/auth/verify-email/:token
// ─────────────────────────────────────────────
export const verifyEmail = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const hashedToken = crypto.createHash('sha256').update(req.params.token as string).digest('hex');

  const user = await User.findOne({
    emailVerificationToken: hashedToken,
    emailVerificationExpires: { $gt: Date.now() },
  }).select('+emailVerificationToken +emailVerificationExpires');

  if (!user) return next(new AppError('Token is invalid or has expired.', 400));

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save({ validateBeforeSave: false });

  sendSuccess(res, { message: 'Email verified successfully.' });
});

// ─────────────────────────────────────────────
// @route  POST /api/auth/forgot-password
// ─────────────────────────────────────────────
export const forgotPassword = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const user = await User.findOne({ email: req.body.email });
  if (!user) return next(new AppError('No account found with that email.', 404));

  const resetToken = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

  try {
    await sendEmail({
      to: user.email,
      subject: 'WealthWise - Password Reset',
      html: emailTemplates.resetPassword(user.name, resetUrl),
    });
    sendSuccess(res, { message: 'Password reset email sent.' });
  } catch {
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save({ validateBeforeSave: false });
    return next(new AppError('Failed to send email. Try again later.', 500));
  }
});

// ─────────────────────────────────────────────
// @route  PATCH /api/auth/reset-password/:token
// ─────────────────────────────────────────────
export const resetPassword = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const hashedToken = crypto.createHash('sha256').update(req.params.token as string).digest('hex');

  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  }).select('+passwordResetToken +passwordResetExpires');

  if (!user) return next(new AppError('Token is invalid or has expired.', 400));

  user.password = req.body.password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  sendSuccess(res, { message: 'Password reset successful. Please log in.' });
});

// ─────────────────────────────────────────────
// @route  GET /api/auth/me
// ─────────────────────────────────────────────
export const getMe = catchAsync(async (req: AuthRequest, res: Response) => {
  const user = await User.findById(req.user!._id);
  sendSuccess(res, { data: { user } });
});

// ─────────────────────────────────────────────
// @route  PATCH /api/auth/change-password
// ─────────────────────────────────────────────
export const changePassword = catchAsync(async (req: AuthRequest, res: Response, next: NextFunction) => {
  const user = await User.findById(req.user!._id).select('+password');
  if (!user) return next(new AppError('User not found.', 404));

  if (!(await user.comparePassword(req.body.currentPassword))) {
    return next(new AppError('Current password is incorrect.', 401));
  }

  user.password = req.body.newPassword;
  await user.save();

  sendSuccess(res, { message: 'Password changed successfully.' });
});

// ─────────────────────────────────────────────
// @route  PATCH /api/auth/update-profile
// ─────────────────────────────────────────────
export const updateProfile = catchAsync(async (req: AuthRequest, res: Response) => {
  const { name, currency, timezone, avatar } = req.body;
  const user = await User.findByIdAndUpdate(
    req.user!._id,
    { name, currency, timezone, avatar },
    { new: true, runValidators: true }
  );
  sendSuccess(res, { message: 'Profile updated.', data: { user } });
});
