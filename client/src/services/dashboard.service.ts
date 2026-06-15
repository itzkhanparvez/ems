import api from '@/lib/axios';
import { DashboardData, ApiResponse } from '@/types';

export const dashboardService = {
  get: () => api.get<ApiResponse<DashboardData>>('/api/dashboard'),
};
