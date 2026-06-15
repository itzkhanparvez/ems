'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';

const schema = z.object({
  name: z.string().min(1, 'Charge name required'),
  type: z.enum(['percentage', 'fixed']),
  value: z.string().refine((v) => Number(v) > 0, 'Must be positive'),
  minAmount: z.string().optional(),
  maxAmount: z.string().optional(),
  description: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface ChargeFormProps {
  onSubmit: (values: any) => void;
  isLoading?: boolean;
}

const typeOptions = [
  { value: 'percentage', label: 'Percentage (%)' },
  { value: 'fixed', label: 'Fixed Amount' },
];

export function ChargeForm({ onSubmit, isLoading }: ChargeFormProps) {
  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { type: 'percentage' },
  });

  const handleFormSubmit = (values: FormValues) => {
    onSubmit({
      ...values,
      value: Number(values.value),
      minAmount: values.minAmount ? Number(values.minAmount) : undefined,
      maxAmount: values.maxAmount ? Number(values.maxAmount) : undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
      <Input label="Charge Name" placeholder="e.g. Cashout, Send Money" error={errors.name?.message} required {...register('name')} />
      <div className="grid grid-cols-2 gap-4">
        <Select label="Type" options={typeOptions} required {...register('type')} />
        <Input label="Value" type="number" step="0.01" min="0" placeholder="1.85" error={errors.value?.message} required {...register('value')} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Input label="Min Charge (optional)" type="number" step="0.01" min="0" placeholder="0" {...register('minAmount')} />
        <Input label="Max Charge (optional)" type="number" step="0.01" min="0" placeholder="0" {...register('maxAmount')} />
      </div>
      <Input label="Description (optional)" placeholder="Brief description" {...register('description')} />
      <Button type="submit" className="w-full" isLoading={isLoading}>Add Charge</Button>
    </form>
  );
}
