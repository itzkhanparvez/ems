'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardHeader, CardBody, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/store/auth.store';
import { useUpdateProfile } from '@/hooks/useAuth';
import { useMutation } from '@tanstack/react-query';
import { authService } from '@/services/auth.service';
import toast from 'react-hot-toast';
import { getInitials } from '@/lib/utils';
import { Eye, EyeOff } from 'lucide-react';

const profileSchema = z.object({
  name: z.string().min(2).max(50),
  currency: z.string(),
  timezone: z.string(),
});
const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Required'),
  newPassword: z.string().min(8, 'Min 8 chars').regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Uppercase, lowercase & number required'),
  confirmPassword: z.string(),
}).refine((d) => d.newPassword === d.confirmPassword, { message: "Passwords don't match", path: ['confirmPassword'] });

const currencyOptions = [
  { value: 'BDT', label: 'BDT — Bangladeshi Taka' },
  { value: 'USD', label: 'USD — US Dollar' },
  { value: 'EUR', label: 'EUR — Euro' },
  { value: 'GBP', label: 'GBP — British Pound' },
];
const timezoneOptions = [
  { value: 'Asia/Dhaka', label: 'Asia/Dhaka (UTC+6)' },
  { value: 'UTC', label: 'UTC' },
  { value: 'America/New_York', label: 'America/New_York (UTC-5)' },
  { value: 'Europe/London', label: 'Europe/London (UTC+0)' },
  { value: 'Asia/Dubai', label: 'Asia/Dubai (UTC+4)' },
];

export default function SettingsPage() {
  const { user } = useAuthStore();
  const { mutate: updateProfile, isPending: profileLoading } = useUpdateProfile();
  const [showPw, setShowPw] = useState(false);

  const { mutate: changePw, isPending: pwLoading } = useMutation({
    mutationFn: (d: any) => authService.changePassword(d.currentPassword, d.newPassword),
    onSuccess: () => toast.success('Password changed'),
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const { register: regProfile, handleSubmit: handleProfile, formState: { errors: profErrors } } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name || '', currency: user?.currency || 'BDT', timezone: user?.timezone || 'Asia/Dhaka' },
  });
  const { register: regPw, handleSubmit: handlePw, reset: resetPw, formState: { errors: pwErrors } } = useForm({
    resolver: zodResolver(passwordSchema),
  });

  return (
    <AppLayout title="Settings">
      <div className="space-y-6 max-w-2xl mx-auto">
        {/* Profile */}
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
          </CardHeader>
          <CardBody>
            {/* Avatar */}
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 text-xl font-bold">
                {user ? getInitials(user.name) : 'U'}
              </div>
              <div>
                <p className="font-semibold text-slate-900">{user?.name}</p>
                <p className="text-sm text-slate-500">{user?.email}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`w-2 h-2 rounded-full ${user?.isEmailVerified ? 'bg-emerald-500' : 'bg-amber-400'}`} />
                  <span className="text-xs text-slate-500">{user?.isEmailVerified ? 'Email verified' : 'Email not verified'}</span>
                </div>
              </div>
            </div>

            <form onSubmit={handleProfile((v) => updateProfile(v))} className="space-y-4">
              <Input label="Full Name" error={profErrors.name?.message as string | undefined} required {...regProfile('name')} />
              <Select label="Default Currency" options={currencyOptions} {...regProfile('currency')} />
              <Select label="Timezone" options={timezoneOptions} {...regProfile('timezone')} />
              <Button type="submit" isLoading={profileLoading}>Save Profile</Button>
            </form>
          </CardBody>
        </Card>

        {/* Change Password */}
        <Card>
          <CardHeader><CardTitle>Change Password</CardTitle></CardHeader>
          <CardBody>
            <form onSubmit={handlePw((v) => changePw(v, { onSuccess: () => resetPw() }))} className="space-y-4">
              <Input
                label="Current Password"
                type={showPw ? 'text' : 'password'}
                error={pwErrors.currentPassword?.message as string | undefined}
                rightIcon={<button type="button" onClick={() => setShowPw((s) => !s)}>{showPw ? <EyeOff size={16} /> : <Eye size={16} />}</button>}
                required
                {...regPw('currentPassword')}
              />
              <Input
                label="New Password"
                type={showPw ? 'text' : 'password'}
                error={pwErrors.newPassword?.message as string | undefined}
                required
                {...regPw('newPassword')}
              />
              <Input
                label="Confirm New Password"
                type={showPw ? 'text' : 'password'}
                error={pwErrors.confirmPassword?.message as string | undefined}
                required
                {...regPw('confirmPassword')}
              />
              <Button type="submit" isLoading={pwLoading}>Change Password</Button>
            </form>
          </CardBody>
        </Card>

        {/* Account info */}
        <Card>
          <CardHeader><CardTitle>Account Information</CardTitle></CardHeader>
          <CardBody className="space-y-3 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Member since</span>
              <span className="font-medium text-slate-900">{user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Last login</span>
              <span className="font-medium text-slate-900">{user?.lastLogin ? new Date(user.lastLogin).toLocaleString() : '—'}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Email verified</span>
              <span className={`font-medium ${user?.isEmailVerified ? 'text-emerald-600' : 'text-amber-500'}`}>
                {user?.isEmailVerified ? 'Yes' : 'No'}
              </span>
            </div>
          </CardBody>
        </Card>
      </div>
    </AppLayout>
  );
}
