import api from '@/lib/axios';
import { Loan, ApiResponse } from '@/types';

export const loanService = {
  getAll: (params?: { type?: string; status?: string; page?: number; limit?: number }) =>
    api.get<ApiResponse<{ loans: Loan[] }>>('/api/loans', { params }),
  getOne: (id: string) => api.get<ApiResponse<{ loan: Loan }>>(`/api/loans/${id}`),
  create: (payload: any) => api.post<ApiResponse<{ loan: Loan }>>('/api/loans', payload),
  update: (id: string, payload: any) => api.patch<ApiResponse<{ loan: Loan }>>(`/api/loans/${id}`, payload),
  recordPayment: (id: string, payload: any) =>
    api.post<ApiResponse<{ loan: Loan }>>(`/api/loans/${id}/payment`, payload),
  getSummary: () => api.get('/api/loans/summary'),
};
