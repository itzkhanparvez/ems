'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { paymentMethodService } from '@/services/paymentMethod.service';

export const PM_KEY = 'payment-methods';

export function usePaymentMethods() {
  return useQuery({
    queryKey: [PM_KEY],
    queryFn: async () => {
      const { data } = await paymentMethodService.getAll();
      return data.data.paymentMethods;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreatePaymentMethod() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: any) => paymentMethodService.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [PM_KEY] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Payment method added');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed'),
  });
}

export function useUpdatePaymentMethod() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      paymentMethodService.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [PM_KEY] });
      toast.success('Updated');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed'),
  });
}

export function useDeletePaymentMethod() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => paymentMethodService.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [PM_KEY] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Payment method removed');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed'),
  });
}

export function useAddCharge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, charge }: { id: string; charge: any }) =>
      paymentMethodService.addCharge(id, charge),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [PM_KEY] });
      toast.success('Charge added');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed'),
  });
}

export function useRemoveCharge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, chargeId }: { id: string; chargeId: string }) =>
      paymentMethodService.removeCharge(id, chargeId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [PM_KEY] });
      toast.success('Charge removed');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed'),
  });
}
