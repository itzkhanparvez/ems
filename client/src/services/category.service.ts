import api from '@/lib/axios';
import { Category, ApiResponse } from '@/types';

export const categoryService = {
  getAll: (type?: 'income' | 'expense') =>
    api.get<ApiResponse<{ categories: Category[] }>>('/api/categories', { params: type ? { type } : {} }),
  create: (payload: any) => api.post<ApiResponse<{ category: Category }>>('/api/categories', payload),
  update: (id: string, payload: any) => api.patch<ApiResponse<{ category: Category }>>(`/api/categories/${id}`, payload),
  delete: (id: string) => api.delete(`/api/categories/${id}`),
};
