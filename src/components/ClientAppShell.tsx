'use client';

import { ReactNode } from 'react';
import { LayoutShell } from './LayoutShell';
import { DemoDbProvider } from './demo/DemoDbProvider';
import { PwaProvider } from './pwa/PwaProvider';
import { AppProvider } from '../state/AppContext';

export function ClientAppShell({ children }: { children: ReactNode }) {
  return (
    <AppProvider>
      <PwaProvider>
        <DemoDbProvider>
          <LayoutShell>{children}</LayoutShell>
        </DemoDbProvider>
      </PwaProvider>
    </AppProvider>
  );
}
