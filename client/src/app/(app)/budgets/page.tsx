'use client';
import { useState } from 'react';
import { Plus, PieChart, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { AppLayout } from '@/components/layout/AppLayout';
import { BudgetProgress } from '@/components/dashboard/BudgetProgress';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Card, CardHeader, CardBody, CardTitle } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { useBudgets, useCreateBudget, useDeleteBudget } from '@/hooks/useBudgets';
import { categoryService } from '@/services/category.service';
import { formatCurrency } from '@/lib/utils';
import { cn } from '@/lib/utils';

const schema = z.object({
  name: z.string().min(1, 'Name required').max(100),
  category: z.string().min(1, 'Select a category'),
  period: z.enum(['weekly', 'monthly', 'quarterly', 'yearly', 'custom']),
  amount: z.string().refine((v) => Number(v) > 0, 'Must be positive'),
  startDate: z.string().min(1),
  endDate: z.string().optional(),
  alertThreshold: z.string().default('80'),
});
type FormValues = z.infer<typeof schema>;

const periodOptions = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'yearly', label: 'Yearly' },
  { value: 'custom', label: 'Custom Range' },
];

export default function BudgetsPage() {
  const { data: budgets = [], isLoading } = useBudgets();
  const { mutate: create, isPending: creating } = useCreateBudget();
  const { mutate: remove } = useDeleteBudget();
  const [addModal, setAddModal] = useState(false);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', 'expense'],
    queryFn: async () => { const { data } = await categoryService.getAll('expense'); return data.data.categories; },
  });
  const categoryOptions = categories.map((c) => ({ value: c._id, label: `${c.icon} ${c.name}` }));

  const { register, handleSubmit, watch, formState: { errors }, reset } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      period: 'monthly',
      alertThreshold: '80',
      startDate: new Date().toISOString().split('T')[0],
    },
  });

  const period = watch('period');

  const totalBudget = budgets.reduce((s, b) => s + b.amount, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spentAmount, 0);
  const overBudget = budgets.filter((b) => b.isOverBudget).length;

  const handleCreate = (values: FormValues) => {
    create(
      { ...values, amount: Number(values.amount), alertThreshold: Number(values.alertThreshold) },
      { onSuccess: () => { reset(); setAddModal(false); } }
    );
  };

  return (
    <AppLayout title="Budgets">
      <div className="space-y-5 max-w-4xl mx-auto">
        {/* Overview */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-indigo-50 rounded-2xl p-4">
            <p className="text-xs text-indigo-600 font-medium">Total Budgeted</p>
            <p className="text-xl font-bold text-indigo-700 mt-1">{formatCurrency(totalBudget)}</p>
          </div>
          <div className="bg-red-50 rounded-2xl p-4">
            <p className="text-xs text-red-500 font-medium">Total Spent</p>
            <p className="text-xl font-bold text-red-600 mt-1">{formatCurrency(totalSpent)}</p>
          </div>
          <div className={cn('rounded-2xl p-4', overBudget > 0 ? 'bg-red-100' : 'bg-emerald-50')}>
            <p className={cn('text-xs font-medium', overBudget > 0 ? 'text-red-600' : 'text-emerald-600')}>Over Budget</p>
            <p className={cn('text-xl font-bold mt-1', overBudget > 0 ? 'text-red-700' : 'text-emerald-700')}>{overBudget} budget{overBudget !== 1 ? 's' : ''}</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Budget Limits</CardTitle>
              <Button size="sm" onClick={() => setAddModal(true)}><Plus size={15} /> Add Budget</Button>
            </div>
          </CardHeader>
          <CardBody>
            {isLoading
              ? <div className="space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="h-16"><SkeletonCard /></div>)}</div>
              : budgets.length === 0
                ? <EmptyState icon={<PieChart size={40} />} title="No budgets set" description="Set spending limits per category to stay on track" action={{ label: '+ Add Budget', onClick: () => setAddModal(true) }} />
                : (
                  <div className="space-y-5">
                    {budgets.map((b) => (
                      <div key={b._id} className="flex items-start gap-3">
                        <div className="flex-1"><BudgetProgress budget={b} /></div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-slate-400 hover:text-red-500 hover:bg-red-50 shrink-0 mt-1"
                          onClick={() => remove(b._id)}
                        >
                          <Trash2 size={15} />
                        </Button>
                      </div>
                    ))}
                  </div>
                )
            }
          </CardBody>
        </Card>
      </div>

      <Modal isOpen={addModal} onClose={() => setAddModal(false)} title="Create Budget" size="md">
        <form onSubmit={handleSubmit(handleCreate)} className="space-y-4">
          <Input label="Budget Name" placeholder="e.g. Monthly Food Budget" error={errors.name?.message} required {...register('name')} />
          <Select label="Category" options={categoryOptions} placeholder="Select category" error={errors.category?.message} required {...register('category')} />
          <div className="grid grid-cols-2 gap-4">
            <Select label="Period" options={periodOptions} required {...register('period')} />
            <Input label="Amount" type="number" step="0.01" min="0" placeholder="0.00" error={errors.amount?.message} required {...register('amount')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Start Date" type="date" required {...register('startDate')} />
            {period === 'custom' && <Input label="End Date" type="date" {...register('endDate')} />}
          </div>
          <Input label="Alert at %" type="number" min="1" max="100" placeholder="80" hint="Alert when this % is spent" {...register('alertThreshold')} />
          <Button type="submit" className="w-full" isLoading={creating}>Create Budget</Button>
        </form>
      </Modal>
    </AppLayout>
  );
}
