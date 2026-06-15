import api from '@/lib/axios';
import { User, ApiResponse } from '@/types';

export interface LoginPayload { email: string; password: string; }
export interface RegisterPayload { name: string; email: string; password: string; currency?: string; }

export const authService = {
  register: (payload: RegisterPayload) =>
    api.post<ApiResponse<{ user: User; accessToken: string }>>('/api/auth/register', payload),

  login: (payload: LoginPayload) =>
    api.post<ApiResponse<{ user: User; accessToken: string }>>('/api/auth/login', payload),

  logout: () => api.post('/api/auth/logout'),

  getMe: () => api.get<ApiResponse<{ user: User }>>('/api/auth/me'),

  refreshToken: () => api.post<ApiResponse<{ accessToken: string }>>('/api/auth/refresh-token'),

  verifyEmail: (token: string) => api.get(`/api/auth/verify-email/${token}`),

  forgotPassword: (email: string) => api.post('/api/auth/forgot-password', { email }),

  resetPassword: (token: string, password: string) =>
    api.patch(`/api/auth/reset-password/${token}`, { password }),

  changePassword: (currentPassword: string, newPassword: string) =>
    api.patch('/api/auth/change-password', { currentPassword, newPassword }),

  updateProfile: (data: Partial<Pick<User, 'name' | 'currency' | 'timezone' | 'avatar'>>) =>
    api.patch<ApiResponse<{ user: User }>>('/api/auth/update-profile', data),
};
