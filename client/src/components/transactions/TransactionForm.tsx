'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { usePaymentMethods } from '@/hooks/usePaymentMethods';
import { useQuery } from '@tanstack/react-query';
import { categoryService } from '@/services/category.service';
import { TransactionType } from '@/types';
import { cn } from '@/lib/utils';

const schema = z.object({
  type: z.enum(['income', 'expense']),
  amount: z.string().min(1, 'Amount required').refine((v) => Number(v) > 0, 'Must be positive'),
  paymentMethod: z.string().min(1, 'Select a wallet/method'),
  category: z.string().min(1, 'Select a category'),
  description: z.string().max(200).optional(),
  date: z.string().min(1, 'Date required'),
});

type FormValues = z.infer<typeof schema>;

interface TransactionFormProps {
  onSuccess: () => void;
  onSubmit: (values: any) => void;
  isLoading?: boolean;
}

const typeOptions = [
  { value: 'income', label: '💰 Income' },
  { value: 'expense', label: '💸 Expense' },
];

const statusOptions = [
  { value: 'completed', label: 'Completed' },
  { value: 'pending', label: 'Pending' },
];

export function TransactionForm({ onSubmit, isLoading }: TransactionFormProps) {
  const { data: methods = [] } = usePaymentMethods();
  
  // Find default wallet
  const defaultMethod = methods.find((m) => m.isDefault)?._id || methods[0]?._id || '';
  
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: 'expense' as const,
      date: new Date().toISOString().split('T')[0],
      paymentMethod: defaultMethod,
    },
  });

  const txType = watch('type');

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', txType],
    queryFn: async () => {
      const { data } = await categoryService.getAll(txType as 'income' | 'expense');
      return data.data.categories;
    },
  });

  const methodOptions = methods.map((m) => ({ value: m._id, label: `${m.icon} ${m.name}` }));
  const categoryOptions = categories.map((c) => ({ value: c._id, label: `${c.icon} ${c.name}` }));

  const handleFormSubmit = (values: FormValues) => {
    onSubmit({
      ...values,
      amount: Number(values.amount),
      status: 'completed', // Always completed for income/expense
    });
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit as any)} className="space-y-4">
      {/* Type tabs */}
      <div className="flex gap-2 p-1 bg-slate-100 rounded-xl">
        {typeOptions.map((opt) => (
          <label
            key={opt.value}
            className={cn(
              'flex-1 text-center py-2 rounded-lg text-sm font-medium cursor-pointer transition-all',
              txType === opt.value
                ? 'bg-white shadow-sm text-slate-900'
                : 'text-slate-500 hover:text-slate-700'
            )}
          >
            <input type="radio" value={opt.value} {...register('type')} className="sr-only" />
            {opt.label}
          </label>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <Input
            label="Amount"
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            error={errors.amount?.message}
            required
            {...register('amount')}
          />
        </div>
        <Select
          label="Wallet / Method"
          options={methodOptions}
          placeholder="Select method"
          error={errors.paymentMethod?.message}
          required
          {...register('paymentMethod')}
        />
        <Select
          label="Category"
          options={categoryOptions}
          placeholder="Select category"
          error={errors.category?.message}
          required
          {...register('category')}
        />
        <div className="col-span-2">
          <Input
            label="Description (optional)"
            placeholder="What was this for?"
            error={errors.description?.message}
            {...register('description')}
          />
        </div>
        <div className="col-span-2">
          <Input
            label="Date"
            type="date"
            error={errors.date?.message}
            required
            {...register('date')}
          />
        </div>
      </div>

      <Button type="submit" className="w-full" isLoading={isLoading}>
        Save Transaction
      </Button>
    </form>
  );
}
