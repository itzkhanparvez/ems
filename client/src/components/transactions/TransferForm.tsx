'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { usePaymentMethods } from '@/hooks/usePaymentMethods';
import { formatCurrency } from '@/lib/utils';
import { Charge } from '@/types';

const schema = z.object({
  fromMethodId: z.string().min(1, 'Select source'),
  toMethodId: z.string().min(1, 'Select destination'),
  amount: z.string().refine((v) => Number(v) > 0, 'Must be positive'),
  chargeId: z.string().optional(),
  description: z.string().optional(),
  date: z.string().min(1),
  reference: z.string().optional(),
}).refine((d) => d.fromMethodId !== d.toMethodId, {
  message: 'Source and destination cannot be the same',
  path: ['toMethodId'],
});

type FormValues = z.infer<typeof schema>;

interface TransferFormProps {
  onSubmit: (values: any) => void;
  isLoading?: boolean;
}

export function TransferForm({ onSubmit, isLoading }: TransferFormProps) {
  const { data: methods = [] } = usePaymentMethods();
  const [previewCharge, setPreviewCharge] = useState<number>(0);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { date: new Date().toISOString().split('T')[0] },
  });

  const fromId = watch('fromMethodId');
  const chargeId = watch('chargeId');
  const amount = Number(watch('amount') || 0);

  const fromMethod = methods.find((m) => m._id === fromId);
  const charges: Charge[] = fromMethod?.charges || [];

  const chargeOptions = [
    { value: '', label: 'No charge' },
    ...charges.map((c) => ({
      value: c._id,
      label: `${c.name} (${c.type === 'percentage' ? `${c.value}%` : formatCurrency(c.value, fromMethod?.currency)})`,
    })),
  ];

  const methodOptions = methods.map((m) => ({
    value: m._id,
    label: `${m.icon} ${m.name} — ${formatCurrency(m.balance, m.currency)}`,
  }));

  // Preview charge
  const selectedCharge = charges.find((c) => c._id === chargeId);
  const calcCharge = () => {
    if (!selectedCharge || !amount) return 0;
    let c = selectedCharge.type === 'percentage' ? (amount * selectedCharge.value) / 100 : selectedCharge.value;
    if (selectedCharge.minAmount) c = Math.max(c, selectedCharge.minAmount);
    if (selectedCharge.maxAmount) c = Math.min(c, selectedCharge.maxAmount);
    return c;
  };

  const chargeAmount = calcCharge();
  const netAmount = amount - chargeAmount;

  const handleFormSubmit = (values: FormValues) => {
    onSubmit({ ...values, amount: Number(values.amount) });
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
      <Select
        label="From Wallet"
        options={methodOptions}
        placeholder="Select source"
        error={errors.fromMethodId?.message}
        required
        {...register('fromMethodId')}
      />
      <Select
        label="To Wallet"
        options={methodOptions}
        placeholder="Select destination"
        error={errors.toMethodId?.message}
        required
        {...register('toMethodId')}
      />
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

      {/* Charge selector */}
      {charges.length > 0 && (
        <Select
          label="Apply Charge"
          options={chargeOptions}
          hint="Select the charge type for this transfer"
          {...register('chargeId')}
        />
      )}

      {/* Preview */}
      {amount > 0 && (
        <div className="bg-slate-50 rounded-xl p-4 space-y-2 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Transfer Amount</span>
            <span className="font-medium">{formatCurrency(amount, fromMethod?.currency)}</span>
          </div>
          {chargeAmount > 0 && (
            <div className="flex justify-between text-red-600">
              <span>Charge ({selectedCharge?.name})</span>
              <span>-{formatCurrency(chargeAmount, fromMethod?.currency)}</span>
            </div>
          )}
          <div className="flex justify-between text-slate-900 font-semibold border-t border-slate-200 pt-2">
            <span>Recipient Gets</span>
            <span>{formatCurrency(netAmount, fromMethod?.currency)}</span>
          </div>
        </div>
      )}

      <Input
        label="Description (optional)"
        placeholder="Transfer note"
        {...register('description')}
      />
      <div className="grid grid-cols-2 gap-4">
        <Input label="Date" type="date" required {...register('date')} />
        <Input label="Reference (optional)" placeholder="Ref #" {...register('reference')} />
      </div>

      <Button type="submit" className="w-full" isLoading={isLoading}>
        Complete Transfer
      </Button>
    </form>
  );
}
