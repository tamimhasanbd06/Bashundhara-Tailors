'use client';

import dynamic from 'next/dynamic';
import { useApp } from '../../state/AppContext';
import { useDemoDb } from './DemoDbProvider';

const ChartSkeleton = () => (
  <div className="min-h-[340px] rounded-[16px] border border-line bg-ivory-surface/70 animate-pulse" />
);

const CustomerAnalyticsOverview = dynamic(
  () => import('./DashboardAnalyticsCharts').then((m) => m.CustomerAnalyticsOverview),
  { ssr: false, loading: ChartSkeleton },
);
const EmployeeAnalyticsOverview = dynamic(
  () => import('./DashboardAnalyticsCharts').then((m) => m.EmployeeAnalyticsOverview),
  { ssr: false, loading: ChartSkeleton },
);
const DeskAnalyticsOverview = dynamic(
  () => import('./DashboardAnalyticsCharts').then((m) => m.DeskAnalyticsOverview),
  { ssr: false, loading: ChartSkeleton },
);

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
