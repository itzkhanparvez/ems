import api from '@/lib/axios';
import { PaymentMethod, Charge, ApiResponse } from '@/types';

export const paymentMethodService = {
  getAll: () => api.get<ApiResponse<{ paymentMethods: PaymentMethod[] }>>('/api/payment-methods'),
  getOne: (id: string) => api.get<ApiResponse<{ paymentMethod: PaymentMethod }>>(`/api/payment-methods/${id}`),
  create: (payload: any) => api.post<ApiResponse<{ paymentMethod: PaymentMethod }>>('/api/payment-methods', payload),
  update: (id: string, payload: any) => api.patch<ApiResponse<{ paymentMethod: PaymentMethod }>>(`/api/payment-methods/${id}`, payload),
  delete: (id: string) => api.delete(`/api/payment-methods/${id}`),
  addCharge: (id: string, charge: Omit<Charge, '_id'>) =>
    api.post<ApiResponse<{ paymentMethod: PaymentMethod }>>(`/api/payment-methods/${id}/charges`, charge),
  removeCharge: (id: string, chargeId: string) =>
    api.delete<ApiResponse<{ paymentMethod: PaymentMethod }>>(`/api/payment-methods/${id}/charges/${chargeId}`),
};
