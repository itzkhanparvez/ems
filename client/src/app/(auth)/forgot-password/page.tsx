'use client';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, ArrowLeft } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useForgotPassword } from '@/hooks/useAuth';

const schema = z.object({ email: z.string().email('Valid email required') });
type FormValues = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const { mutate: forgot, isPending, isSuccess } = useForgotPassword();
  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({ resolver: zodResolver(schema) });

  if (isSuccess) {
    return (
      <div className="text-center py-4">
        <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Mail size={24} className="text-emerald-600" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">Check your inbox</h2>
        <p className="text-slate-500 text-sm">We sent a password reset link to your email. It expires in 10 minutes.</p>
        <Link href="/login" className="mt-6 inline-flex items-center gap-2 text-indigo-600 font-medium text-sm hover:text-indigo-700">
          <ArrowLeft size={16} /> Back to login
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="mb-7">
        <h1 className="text-2xl font-bold text-slate-900">Reset password</h1>
        <p className="mt-1.5 text-slate-500 text-sm">Enter your email and we&apos;ll send a reset link</p>
      </div>
      <form onSubmit={handleSubmit((v) => forgot(v.email))} className="space-y-4">
        <Input label="Email" type="email" placeholder="you@example.com" error={errors.email?.message} leftIcon={<Mail size={16} />} required {...register('email')} />
        <Button type="submit" className="w-full" isLoading={isPending}>Send Reset Link</Button>
      </form>
      <Link href="/login" className="mt-6 flex items-center justify-center gap-2 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft size={16} /> Back to login
      </Link>
    </>
  );
}
