'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { budgetService } from '@/services/budget.service';

export const BUDGETS_KEY = 'budgets';

export function useBudgets() {
  return useQuery({
    queryKey: [BUDGETS_KEY],
    queryFn: async () => {
      const { data } = await budgetService.getAll();
      return data.data.budgets;
    },
  });
}

export function useCreateBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: any) => budgetService.create(payload),
    onSuccess: () => { qc.invalidateQueries({ queryKey: [BUDGETS_KEY] }); toast.success('Budget created'); },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed'),
  });
}

export function useUpdateBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) => budgetService.update(id, payload),
    onSuccess: () => { qc.invalidateQueries({ queryKey: [BUDGETS_KEY] }); toast.success('Budget updated'); },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed'),
  });
}

export function useDeleteBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => budgetService.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: [BUDGETS_KEY] }); toast.success('Budget removed'); },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed'),
  });
}
