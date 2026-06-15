'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { usePaymentMethods } from '@/hooks/usePaymentMethods';

const schema = z.object({
  type: z.enum(['borrowed', 'lent']),
  personName: z.string().min(1, 'Name required').max(100),
  personContact: z.string().optional(),
  paymentMethod: z.string().min(1, 'Select a wallet'),
  principalAmount: z.string().refine((v) => Number(v) > 0, 'Must be positive'),
  interestRate: z.string().default('0'),
  loanDate: z.string().min(1, 'Date required'),
  dueDate: z.string().optional(),
  description: z.string().min(1, 'Description required'),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface LoanFormProps {
  defaultType?: 'borrowed' | 'lent';
  onSubmit: (values: any) => void;
  isLoading?: boolean;
}

const typeOptions = [
  { value: 'borrowed', label: '📥 Borrowed (I owe someone)' },
  { value: 'lent', label: '📤 Lent (Someone owes me)' },
];

export function LoanForm({ defaultType = 'borrowed', onSubmit, isLoading }: LoanFormProps) {
  const { data: methods = [] } = usePaymentMethods();
  const methodOptions = methods.map((m) => ({ value: m._id, label: `${m.icon} ${m.name}` }));

  const { register, handleSubmit, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: defaultType,
      interestRate: '0',
      loanDate: new Date().toISOString().split('T')[0],
    },
  });

  const loanType = watch('type');
  const principal = Number(watch('principalAmount') || 0);
  const rate = Number(watch('interestRate') || 0);
  const total = principal + (principal * rate) / 100;

  const handleFormSubmit = (values: FormValues) => {
    onSubmit({
      ...values,
      principalAmount: Number(values.principalAmount),
      interestRate: Number(values.interestRate),
    });
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
      {/* Type */}
      <div className="flex gap-2 p-1 bg-slate-100 rounded-xl">
        {typeOptions.map((opt) => (
          <label
            key={opt.value}
            className={`flex-1 text-center py-2 rounded-lg text-sm font-medium cursor-pointer transition-all
              ${loanType === opt.value ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <input type="radio" value={opt.value} {...register('type')} className="sr-only" />
            {opt.label}
          </label>
        ))}
      </div>

      <Input label="Person Name" placeholder="Full name" error={errors.personName?.message} required {...register('personName')} />
      <Input label="Contact (optional)" placeholder="Phone or email" {...register('personContact')} />
      <Select label="Wallet / Method" options={methodOptions} placeholder="Select wallet" error={errors.paymentMethod?.message} required {...register('paymentMethod')} />

      <div className="grid grid-cols-2 gap-4">
        <Input label="Principal Amount" type="number" step="0.01" min="0" placeholder="0.00" error={errors.principalAmount?.message} required {...register('principalAmount')} />
        <Input label="Interest Rate %" type="number" step="0.01" min="0" placeholder="0" hint="Annual interest %" {...register('interestRate')} />
      </div>

      {/* Summary */}
      {principal > 0 && (
        <div className="bg-slate-50 rounded-xl p-3 text-sm space-y-1">
          <div className="flex justify-between text-slate-600"><span>Principal</span><span>{principal.toFixed(2)}</span></div>
          {rate > 0 && <div className="flex justify-between text-slate-600"><span>Interest ({rate}%)</span><span>{((principal * rate) / 100).toFixed(2)}</span></div>}
          <div className="flex justify-between font-semibold text-slate-900 border-t border-slate-200 pt-1"><span>Total</span><span>{total.toFixed(2)}</span></div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <Input label="Loan Date" type="date" required {...register('loanDate')} />
        <Input label="Due Date (optional)" type="date" {...register('dueDate')} />
      </div>
      <Input label="Description" placeholder="Purpose of loan" error={errors.description?.message} required {...register('description')} />
      <Textarea label="Notes (optional)" placeholder="Additional notes..." {...register('notes')} />

      <Button type="submit" className="w-full" isLoading={isLoading}>
        {loanType === 'borrowed' ? 'Record Borrowed Money' : 'Record Lent Money'}
      </Button>
    </form>
  );
}
