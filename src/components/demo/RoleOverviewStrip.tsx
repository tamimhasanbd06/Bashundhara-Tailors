'use client';

import { useApp } from '../../state/AppContext';
import {
  CustomerAnalyticsOverview,
  DeskAnalyticsOverview,
  EmployeeAnalyticsOverview,
} from './DashboardAnalyticsCharts';
import { useDemoDb } from './DemoDbProvider';

export type RoleOverviewVariant = 'customer' | 'employee' | 'desk';

/**
 * Phase 15B — Routes each role dashboard to its full dedicated interactive analytics overview
 * backed by live browser IndexedDB demo records.
 */
export function RoleOverviewStrip({ variant }: { variant: RoleOverviewVariant }) {
  const { locale, session, navigate } = useApp();
  const { snapshot } = useDemoDb();

  if (!snapshot) return null;

  if (variant === 'customer') {
    return (
      <CustomerAnalyticsOverview
        snapshot={snapshot}
        locale={locale}
        customerId={session.customerId}
        onNavigate={navigate}
      />
    );
  }

  if (variant === 'employee') {
    return <EmployeeAnalyticsOverview snapshot={snapshot} locale={locale} />;
  }

  return <DeskAnalyticsOverview snapshot={snapshot} locale={locale} />;
}
