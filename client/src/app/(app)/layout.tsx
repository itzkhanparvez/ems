'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';
import { authService } from '@/services/auth.service';

export default function AppRootLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, setAuth, clearAuth } = useAuthStore();
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const verify = async () => {
      // Wait for Zustand to rehydrate from localStorage first
      await new Promise<void>((resolve) => {
        if (useAuthStore.persist.hasHydrated()) {
          resolve();
        } else {
          const unsub = useAuthStore.persist.onFinishHydration(() => {
            unsub();
            resolve();
          });
        }
      });

      const { isAuthenticated: authed, accessToken } = useAuthStore.getState();

      if (!authed || !accessToken) {
        // No local session — try refreshing via httpOnly refresh cookie
        try {
          const { data } = await authService.refreshToken();
          const meRes = await authService.getMe();
          setAuth(meRes.data.data.user, data.data.accessToken);
        } catch {
          clearAuth();
          router.replace('/login');
          return;
        }
      } else {
        // Have a local token — verify it's still valid with the server
        try {
          const meRes = await authService.getMe();
          setAuth(meRes.data.data.user, accessToken);
        } catch {
          // Token invalid — try refresh
          try {
            const { data } = await authService.refreshToken();
            const meRes = await authService.getMe();
            setAuth(meRes.data.data.user, data.data.accessToken);
          } catch {
            clearAuth();
            router.replace('/login');
            return;
          }
        }
      }

      setChecking(false);
    };

    verify();
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps

  if (checking) return null;

  return <>{children}</>;
}
