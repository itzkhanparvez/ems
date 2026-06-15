'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useResetPassword } from '@/hooks/useAuth';

const schema = z.object({
  password: z.string().min(8, 'At least 8 characters').regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Uppercase, lowercase & number required'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, { message: "Passwords don't match", path: ['confirmPassword'] });
type FormValues = z.infer<typeof schema>;

export default function ResetPasswordPage({ params }: { params: { token: string } }) {
  const { mutate: reset, isPending } = useResetPassword();
  const [showPw, setShowPw] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({ resolver: zodResolver(schema) });

  return (
    <>
      <div className="mb-7">
        <h1 className="text-2xl font-bold text-slate-900">Set new password</h1>
        <p className="mt-1.5 text-slate-500 text-sm">Choose a strong, unique password</p>
      </div>
      <form onSubmit={handleSubmit((v) => reset({ token: params.token, password: v.password }))} className="space-y-4">
        <Input
          label="New Password"
          type={showPw ? 'text' : 'password'}
          placeholder="Min 8 chars"
          error={errors.password?.message}
          leftIcon={<Lock size={16} />}
          rightIcon={<button type="button" onClick={() => setShowPw((s) => !s)}>{showPw ? <EyeOff size={16} /> : <Eye size={16} />}</button>}
          required
          {...register('password')}
        />
        <Input label="Confirm Password" type={showPw ? 'text' : 'password'} placeholder="Repeat password" error={errors.confirmPassword?.message} leftIcon={<Lock size={16} />} required {...register('confirmPassword')} />
        <Button type="submit" className="w-full" isLoading={isPending}>Reset Password</Button>
      </form>
    </>
  );
}
