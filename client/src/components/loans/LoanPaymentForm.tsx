'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { usePaymentMethods } from '@/hooks/usePaymentMethods';
import { Loan } from '@/types';
import { formatCurrency } from '@/lib/utils';

const schema = z.object({
  amount: z.string().refine((v) => Number(v) > 0, 'Must be positive'),
  paymentMethodId: z.string().min(1, 'Select a wallet'),
  date: z.string().min(1),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface LoanPaymentFormProps {
  loan: Loan;
  onSubmit: (values: any) => void;
  isLoading?: boolean;
}

export function LoanPaymentForm({ loan, onSubmit, isLoading }: LoanPaymentFormProps) {
  const { data: methods = [] } = usePaymentMethods();
  const methodOptions = methods.map((m) => ({ value: m._id, label: `${m.icon} ${m.name}` }));

  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { date: new Date().toISOString().split('T')[0] },
  });

  const handleFormSubmit = (values: FormValues) => {
    onSubmit({ ...values, amount: Number(values.amount) });
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
      <div className="bg-slate-50 rounded-xl p-4 space-y-2 text-sm">
        <div className="flex justify-between text-slate-600"><span>Total Amount</span><span className="font-medium">{formatCurrency(loan.totalAmount, loan.currency)}</span></div>
        <div className="flex justify-between text-slate-600"><span>Already Paid</span><span className="font-medium text-emerald-600">{formatCurrency(loan.paidAmount, loan.currency)}</span></div>
        <div className="flex justify-between font-semibold text-slate-900 border-t border-slate-200 pt-2"><span>Remaining</span><span className="text-red-600">{formatCurrency(loan.remainingAmount, loan.currency)}</span></div>
      </div>

      <Input
        label="Payment Amount"
        type="number"
        step="0.01"
        min="0"
        max={loan.remainingAmount}
        placeholder="0.00"
        error={errors.amount?.message}
        required
        {...register('amount')}
      />
      <Select label="Payment Wallet" options={methodOptions} placeholder="Select wallet" error={errors.paymentMethodId?.message} required {...register('paymentMethodId')} />
      <Input label="Date" type="date" required {...register('date')} />
      <Input label="Notes (optional)" placeholder="Payment reference..." {...register('notes')} />

      <Button type="submit" className="w-full" isLoading={isLoading}>Record Payment</Button>
    </form>
  );
}
