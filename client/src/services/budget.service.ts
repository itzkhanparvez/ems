import api from '@/lib/axios';
import { Budget, ApiResponse } from '@/types';

export const budgetService = {
  getAll: () => api.get<ApiResponse<{ budgets: Budget[] }>>('/api/budgets'),
  create: (payload: any) => api.post<ApiResponse<{ budget: Budget }>>('/api/budgets', payload),
  update: (id: string, payload: any) => api.patch<ApiResponse<{ budget: Budget }>>(`/api/budgets/${id}`, payload),
  delete: (id: string) => api.delete(`/api/budgets/${id}`),
};
