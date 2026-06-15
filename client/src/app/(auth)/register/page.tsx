'use client';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { Eye, EyeOff, Mail, Lock, User } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { useRegister } from '@/hooks/useAuth';

const schema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(50),
  email: z.string().email('Valid email required'),
  password: z
    .string()
    .min(8, 'At least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Must have uppercase, lowercase & number'),
  confirmPassword: z.string(),
  currency: z.string().default('BDT'),
}).refine((d) => d.password === d.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});
type FormValues = z.infer<typeof schema>;

const currencyOptions = [
  { value: 'BDT', label: 'BDT — Bangladeshi Taka' },
  { value: 'USD', label: 'USD — US Dollar' },
  { value: 'EUR', label: 'EUR — Euro' },
  { value: 'GBP', label: 'GBP — British Pound' },
];

export default function RegisterPage() {
  const { mutate: registerUser, isPending } = useRegister();
  const [showPw, setShowPw] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { currency: 'BDT' },
  });

  return (
    <>
      <div className="mb-7">
        <h1 className="text-2xl font-bold text-slate-900">Create account</h1>
        <p className="mt-1.5 text-slate-500 text-sm">Start managing your finances today</p>
      </div>

      <form onSubmit={handleSubmit((v) => registerUser(v))} className="space-y-4">
        <Input
          label="Full Name"
          placeholder="John Doe"
          autoComplete="name"
          error={errors.name?.message}
          leftIcon={<User size={16} />}
          required
          {...register('name')}
        />
        <Input
          label="Email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          error={errors.email?.message}
          leftIcon={<Mail size={16} />}
          required
          {...register('email')}
        />
        <Select
          label="Primary Currency"
          options={currencyOptions}
          {...register('currency')}
        />
        <Input
          label="Password"
          type={showPw ? 'text' : 'password'}
          placeholder="Min 8 chars, upper+lower+number"
          autoComplete="new-password"
          error={errors.password?.message}
          leftIcon={<Lock size={16} />}
          rightIcon={
            <button type="button" onClick={() => setShowPw((s) => !s)} className="hover:text-slate-600">
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          }
          required
          {...register('password')}
        />
        <Input
          label="Confirm Password"
          type={showPw ? 'text' : 'password'}
          placeholder="Repeat password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          leftIcon={<Lock size={16} />}
          required
          {...register('confirmPassword')}
        />

        <p className="text-xs text-slate-500">
          By creating an account you agree to our{' '}
          <span className="text-indigo-600 cursor-pointer hover:underline">Terms of Service</span>.
        </p>

        <Button type="submit" className="w-full" isLoading={isPending}>
          Create Account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link href="/login" className="text-indigo-600 font-semibold hover:text-indigo-700">
          Sign in
        </Link>
      </p>
    </>
  );
}
