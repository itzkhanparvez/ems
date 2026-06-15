import { Response } from 'express';

interface ApiResponseOptions {
  statusCode?: number;
  message?: string;
  data?: any;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

export const sendSuccess = (
  res: Response,
  { statusCode = 200, message = 'Success', data = null, meta }: ApiResponseOptions
): Response => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    ...(meta && { meta }),
  });
};

export const sendError = (
  res: Response,
  { statusCode = 500, message = 'Internal Server Error' }: ApiResponseOptions
): Response => {
  return res.status(statusCode).json({
    success: false,
    message,
  });
};
