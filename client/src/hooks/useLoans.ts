'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { loanService } from '@/services/loan.service';

export const LOANS_KEY = 'loans';

export function useLoans(params?: any) {
  return useQuery({
    queryKey: [LOANS_KEY, params],
    queryFn: async () => {
      const { data } = await loanService.getAll(params);
      return data;
    },
  });
}

export function useLoanSummary() {
  return useQuery({
    queryKey: [LOANS_KEY, 'summary'],
    queryFn: async () => {
      const { data } = await loanService.getSummary();
      return data.data.summary;
    },
  });
}

export function useCreateLoan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: any) => loanService.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [LOANS_KEY] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['payment-methods'] });
      toast.success('Loan recorded');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed'),
  });
}

export function useRecordLoanPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      loanService.recordPayment(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [LOANS_KEY] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['payment-methods'] });
      toast.success('Payment recorded');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed'),
  });
}
