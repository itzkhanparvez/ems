import api from '@/lib/axios';
import { Transaction, ApiResponse, TransactionFilters } from '@/types';

export const transactionService = {
  getAll: (filters: TransactionFilters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== '') params.append(k, String(v));
    });
    return api.get<ApiResponse<{ transactions: Transaction[] }>>(`/api/transactions?${params}`);
  },

  getOne: (id: string) =>
    api.get<ApiResponse<{ transaction: Transaction }>>(`/api/transactions/${id}`),

  create: (payload: any) =>
    api.post<ApiResponse<{ transaction: Transaction }>>('/api/transactions', payload),

  createTransfer: (payload: {
    fromMethodId: string;
    toMethodId: string;
    amount: number;
    chargeId?: string;
    description?: string;
    notes?: string;
    date?: string;
    reference?: string;
  }) => api.post<ApiResponse<{ transaction: Transaction }>>('/api/transactions/transfer', payload),

  update: (id: string, payload: any) =>
    api.patch<ApiResponse<{ transaction: Transaction }>>(`/api/transactions/${id}`, payload),

  delete: (id: string) => api.delete(`/api/transactions/${id}`),

  getSummary: (params?: { period?: string; startDate?: string; endDate?: string }) =>
    api.get('/api/transactions/summary', { params }),
};
