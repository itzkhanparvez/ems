'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useEffect } from 'react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { PaymentMethod } from '@/types';

const schema = z.object({
  name: z.string().min(1, 'Name required').max(50),
  type: z.enum(['cash', 'bank_account', 'digital_wallet', 'cryptocurrency', 'credit_card', 'other']),
  icon: z.string().default('💳'),
  color: z.string().default('#6366f1'),
  accountNumber: z.string().optional(),
  balance: z.string().default('0'),
  currency: z.string().default('BDT'),
  isDefault: z.boolean().default(false),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface WalletFormProps {
  defaultValues?: Partial<PaymentMethod>;
  onSubmit: (values: any) => void;
  isLoading?: boolean;
  isEdit?: boolean;
}

const typeOptions = [
  { value: 'cash', label: '💵 Cash' },
  { value: 'bank_account', label: '🏦 Bank Account' },
  { value: 'digital_wallet', label: '📱 Digital Wallet' },
  { value: 'cryptocurrency', label: '₿ Cryptocurrency' },
  { value: 'credit_card', label: '💳 Credit Card' },
  { value: 'other', label: '💰 Other' },
];

const currencyOptions = [
  { value: 'BDT', label: 'BDT — Bangladeshi Taka' },
  { value: 'USD', label: 'USD — US Dollar' },
  { value: 'EUR', label: 'EUR — Euro' },
  { value: 'GBP', label: 'GBP — British Pound' },
  { value: 'USDT', label: 'USDT — Tether' },
  { value: 'BTC', label: 'BTC — Bitcoin' },
];

const iconOptions = ['💵', '🏦', '📱', '₿', '💳', '💰', '🪙', '💎', '🏧', '📲'];

export function WalletForm({ defaultValues, onSubmit, isLoading, isEdit }: WalletFormProps) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: defaultValues?.name || '',
      type: (defaultValues?.type as any) || 'cash',
      icon: defaultValues?.icon || '💵',
      color: defaultValues?.color || '#6366f1',
      accountNumber: defaultValues?.accountNumber || '',
      balance: defaultValues?.balance?.toString() || '0',
      currency: defaultValues?.currency || 'BDT',
      isDefault: defaultValues?.isDefault || false,
      notes: defaultValues?.notes || '',
    },
  });

  const selectedIcon = watch('icon');

  const handleFormSubmit = (values: FormValues) => {
    onSubmit({ ...values, balance: Number(values.balance) });
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <Input
            label="Wallet Name"
            placeholder="e.g. bKash, DBBL, Binance"
            error={errors.name?.message}
            required
            {...register('name')}
          />
        </div>
        <Select
          label="Type"
          options={typeOptions}
          error={errors.type?.message}
          required
          {...register('type')}
        />
        <Select
          label="Currency"
          options={currencyOptions}
          {...register('currency')}
        />
      </div>

      {/* Icon picker */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">Icon</label>
        <div className="flex gap-2 flex-wrap">
          {iconOptions.map((icon) => (
            <button
              key={icon}
              type="button"
              onClick={() => setValue('icon', icon)}
              className={`w-9 h-9 rounded-lg text-lg flex items-center justify-center border-2 transition-colors
                ${selectedIcon === icon ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 hover:border-slate-300'}`}
            >
              {icon}
            </button>
          ))}
        </div>
      </div>

      {/* Color */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">Color</label>
        <input type="color" {...register('color')} className="h-10 w-full rounded-lg border border-slate-200 cursor-pointer p-1" />
      </div>

      <Input
        label="Account / Wallet Number (optional)"
        placeholder="xxxx-xxxx-xxxx"
        {...register('accountNumber')}
      />

      {!isEdit && (
        <Input
          label="Opening Balance"
          type="number"
          step="0.01"
          min="0"
          placeholder="0.00"
          hint="Your current balance in this wallet"
          {...register('balance')}
        />
      )}

      <Textarea label="Notes (optional)" placeholder="Any additional notes..." {...register('notes')} />

      <label className="flex items-center gap-2.5 cursor-pointer">
        <input type="checkbox" {...register('isDefault')} className="w-4 h-4 rounded text-indigo-500" />
        <span className="text-sm text-slate-700">Set as default wallet</span>
      </label>

      <Button type="submit" className="w-full" isLoading={isLoading}>
        {isEdit ? 'Update Wallet' : 'Add Wallet'}
      </Button>
    </form>
  );
}
