'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { authService, LoginPayload, RegisterPayload } from '@/services/auth.service';
import { useAuthStore } from '@/store/auth.store';

export function useMe() {
  const { isAuthenticated } = useAuthStore();
  return useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const { data } = await authService.getMe();
      return data.data.user;
    },
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
  });
}

export function useLogin() {
  const { setAuth } = useAuthStore();
  const router = useRouter();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (payload: LoginPayload) => authService.login(payload),
    onSuccess: ({ data }) => {
      setAuth(data.data.user, data.data.accessToken);
      qc.setQueryData(['me'], data.data.user);
      toast.success(`Welcome back, ${data.data.user.name}!`);
      router.push('/dashboard');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Login failed');
    },
  });
}

export function useRegister() {
  const { setAuth } = useAuthStore();
  const router = useRouter();

  return useMutation({
    mutationFn: (payload: RegisterPayload) => authService.register(payload),
    onSuccess: ({ data }) => {
      setAuth(data.data.user, data.data.accessToken);
      toast.success('Account created! Please verify your email.');
      router.push('/dashboard');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Registration failed');
    },
  });
}

export function useLogout() {
  const { clearAuth } = useAuthStore();
  const router = useRouter();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: () => authService.logout(),
    onSuccess: () => {
      clearAuth();
      qc.clear();
      router.push('/login');
      toast.success('Logged out successfully');
    },
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (email: string) => authService.forgotPassword(email),
    onSuccess: () => toast.success('Password reset email sent'),
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to send email'),
  });
}

export function useResetPassword() {
  const router = useRouter();
  return useMutation({
    mutationFn: ({ token, password }: { token: string; password: string }) =>
      authService.resetPassword(token, password),
    onSuccess: () => {
      toast.success('Password reset successful');
      router.push('/login');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Reset failed'),
  });
}

export function useUpdateProfile() {
  const { setUser } = useAuthStore();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => authService.updateProfile(data),
    onSuccess: ({ data }) => {
      setUser(data.data.user);
      qc.setQueryData(['me'], data.data.user);
      toast.success('Profile updated');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Update failed'),
  });
}
