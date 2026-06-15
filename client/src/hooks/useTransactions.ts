'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { transactionService } from '@/services/transaction.service';
import { TransactionFilters } from '@/types';

export const TRANSACTIONS_KEY = 'transactions';

export function useTransactions(filters: TransactionFilters = {}) {
  return useQuery({
    queryKey: [TRANSACTIONS_KEY, filters],
    queryFn: async () => {
      const { data } = await transactionService.getAll(filters);
      return data;
    },
    staleTime: 2 * 60 * 1000,
  });
}

export function useTransaction(id: string) {
  return useQuery({
    queryKey: [TRANSACTIONS_KEY, id],
    queryFn: async () => {
      const { data } = await transactionService.getOne(id);
      return data.data.transaction;
    },
    enabled: !!id,
  });
}

export function useTransactionSummary(params?: any) {
  return useQuery({
    queryKey: ['transaction-summary', params],
    queryFn: async () => {
      const { data } = await transactionService.getSummary(params);
      return data.data;
    },
    staleTime: 2 * 60 * 1000,
  });
}

export function useCreateTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: any) => transactionService.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [TRANSACTIONS_KEY] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['payment-methods'] });
      qc.invalidateQueries({ queryKey: ['transaction-summary'] });
      toast.success('Transaction added');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to add transaction'),
  });
}

export function useCreateTransfer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: any) => transactionService.createTransfer(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [TRANSACTIONS_KEY] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['payment-methods'] });
      toast.success('Transfer completed');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Transfer failed'),
  });
}

export function useDeleteTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => transactionService.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [TRANSACTIONS_KEY] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['payment-methods'] });
      toast.success('Transaction deleted');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Delete failed'),
  });
}

export function useUpdateTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      transactionService.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [TRANSACTIONS_KEY] });
      toast.success('Transaction updated');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Update failed'),
  });
}
