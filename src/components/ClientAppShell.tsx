'use client';

import { ReactNode, Suspense } from 'react';
import { LayoutShell } from './LayoutShell';
import { AppProvider } from '../state/AppContext';

export function ClientAppShell({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-ivory text-ink flex items-center justify-center p-6 text-sm">
          বসুন্ধরা টেইলার্স লোড হচ্ছে...
        </div>
      }
    >
      <AppProvider>
        <LayoutShell>{children}</LayoutShell>
      </AppProvider>
    </Suspense>
  );
}
