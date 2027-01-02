import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { getSocialChannels, sanitizeSocialUrl } from '../config/socialLinks';
import { getLocalDateKey, shouldShowDailyWelcome } from '../components/shell/DailyWelcomeModal';
import {
  buildDailySeries,
  buildDonutArcs,
  filterOrdersByRange,
} from '../components/demo/DashboardAnalyticsCharts';
import { STORAGE_KEYS } from '../services/localStorageStore';
import type { DemoOrder } from '../lib/demo-db';

const ROOT = process.cwd();

function read(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function makeOrder(id: string, createdAt: string, totalBdt: number): DemoOrder {
  return {
    id,
    order_no: `BT-${id}`,
    idempotency_key: `key-${id}`,
    customer_id: 'CUST-1',
    customer_name: 'Test Customer',
    customer_phone: '01700000000',
    customer_email: 'test@example.com',
    order_type: 'READYMADE',
    status: 'confirmed',
    payment_status: 'SIMULATED_SUCCESS',
    payment_method: 'bkash',
    payment_ref: 'SIM-1',
    measurement_pending: false,
    delivery_method: 'pickup',
    delivery_address: 'Madani Nagar',
    discount_code: null,
    subtotal_bdt: totalBdt,
    discount_bdt: 0,
    tax_bdt: 0,
    delivery_charge_bdt: 0,
    total_bdt: totalBdt,
    paid_bdt: totalBdt,
    refunded_bdt: 0,
    due_bdt: 0,
    assigned_employee_id: null,
    assigned_employee_name: null,
    notes: '',
    is_demo: true,
    source: 'demo_created',
    workspace_id: 'ws-1',
    created_at: createdAt,
    updated_at: createdAt,
    cycle_id: 'cyc-1',
  };
}

function run() {
  // 1. Daily welcome Asia/Dhaka timezone rollover check (20:00Z = 02:00 next day in UTC+6)
  const utcEvening = new Date('2027-01-01T20:00:00.000Z');
  assert.equal(getLocalDateKey(utcEvening), '2027-01-02');
  assert.equal(shouldShowDailyWelcome(null, '2027-01-02'), true);
  assert.equal(shouldShowDailyWelcome('2027-01-01', '2027-01-02'), true);
  assert.equal(shouldShowDailyWelcome('2027-01-02', '2027-01-02'), false);

  // 2. Social link sanitizer strictly enforces HTTPS & handles missing values gracefully
  assert.equal(sanitizeSocialUrl(undefined), null);
  assert.equal(sanitizeSocialUrl(''), null);
  assert.equal(sanitizeSocialUrl('   '), null);
  assert.equal(sanitizeSocialUrl('http://example.com'), null);
  assert.equal(sanitizeSocialUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeSocialUrl('not-a-url'), null);
  assert.equal(
    sanitizeSocialUrl('https://www.facebook.com/profile.php?id=61571978537828'),
    'https://www.facebook.com/profile.php?id=61571978537828',
  );

  const channels = getSocialChannels();
  assert.deepEqual(
    channels.map((c) => c.id),
    ['whatsapp', 'facebook', 'instagram', 'linkedin'],
  );
  const fb = channels.find((c) => c.id === 'facebook');
  assert.ok(fb && fb.verified === false, 'Facebook ID must remain marked pending verification');

  // 3. SVG donut arc helper & Phase 15B date-range/series helpers
  const emptyDonut = buildDonutArcs([
    { key: 'a', label: 'A', value: 0, color: '#0f3d2e' },
    { key: 'b', label: 'B', value: 0, color: '#b8924a' },
  ]);
  assert.equal(emptyDonut.total, 0);
  assert.equal(emptyDonut.arcs.length, 0);

  const filledDonut = buildDonutArcs(
    [
      { key: 'confirmed', label: 'Confirmed', value: 2, color: '#0f3d2e' },
      { key: 'stitching', label: 'Stitching', value: 3, color: '#b8924a' },
      { key: 'cancelled', label: 'Cancelled', value: 0, color: '#9a3027' },
    ],
    42,
  );
  assert.equal(filledDonut.total, 5);
  assert.equal(filledDonut.arcs.length, 2);
  const arcSum = filledDonut.arcs.reduce((s, a) => s + a.dash, 0);
  assert.ok(Math.abs(arcSum - filledDonut.circumference) < 0.001, 'Donut arcs must sum to circumference');

  const now = new Date('2027-01-15T12:00:00.000Z');
  const orders = [
    makeOrder('1', '2027-01-14T10:00:00.000Z', 2000),
    makeOrder('2', '2027-01-14T14:00:00.000Z', 1500),
    makeOrder('3', '2026-12-25T10:00:00.000Z', 3000),
    makeOrder('4', '2026-11-01T10:00:00.000Z', 4000),
  ];
  assert.equal(filterOrdersByRange(orders, 'all', now).length, 4);
  assert.equal(filterOrdersByRange(orders, '30d', now).length, 3);
  assert.equal(filterOrdersByRange(orders, '7d', now).length, 2);

  const series = buildDailySeries(orders.slice(0, 3), 'en', (o) => o.total_bdt);
  assert.equal(series.length, 2);
  assert.equal(series[0].value, 3000);
  assert.equal(series[1].value, 3500);
  assert.equal(series[1].count, 2);

  // 4. Phase 15B UI/Branding/Navigation checks
  assert.equal(STORAGE_KEYS.dailyWelcomeDismissedDate, 'bt.welcome.dismissed.date.v1');
  assert.equal(STORAGE_KEYS.tabletRailExpanded, 'bt.tablet.rail.expanded.v1');

  const footer = read('src/components/shell/SiteFooter.tsx');
  assert.ok(footer.includes('tone="light"'), 'Footer logo must use light tone on dark background');

  const tabletNav = read('src/components/shell/TabletNavRail.tsx');
  assert.ok(tabletNav.includes('isStaffRole(session.role)'), 'TabletNavRail must use isStaffRole');
  assert.ok(tabletNav.includes("e.pointerType === 'mouse'"), 'TabletNavRail must support mouse hover expansion');
  assert.ok(!tabletNav.includes("session.role === 'staff'"), 'TabletNavRail must not compare invalid staff role');

  const social = read('src/components/shell/FloatingSocialWidget.tsx');
  assert.ok(social.includes('bt-social-primary-whatsapp'), 'Social widget must highlight WhatsApp as primary');
  assert.ok(social.includes('aria-disabled="true"'), 'Unconfigured social links must be safely disabled');

  const fabrics = read('src/components/catalog/FabricsPageSection.tsx');
  assert.ok(fabrics.includes('bt-fabric-preview-modal'), 'Fabrics page must include Quick Fabric Preview modal');

  const charts = read('src/components/demo/DashboardAnalyticsCharts.tsx');
  for (const fn of [
    'DashboardAnalyticsCharts',
    'CustomerAnalyticsOverview',
    'EmployeeAnalyticsOverview',
    'DeskAnalyticsOverview',
  ]) {
    assert.ok(charts.includes(`export function ${fn}`), `Missing exported analytics overview: ${fn}`);
  }

  // 5. Phase 15 CSS utilities and reduced-motion safeguards exist
  const css = read('src/index.css');
  for (const token of [
    'bt-backdrop-in',
    'bt-drawer-right-in',
    'bt-drawer-left-in',
    'bt-welcome-rise',
    '.bt-compact-card',
    '.bt-social-fab',
    'prefers-reduced-motion',
  ]) {
    assert.ok(css.includes(token), `Missing expected CSS token in src/index.css: ${token}`);
  }

  // 6. Governance & hygiene checks across all Phase 15/15B modules
  const phase15Files = [
    'src/config/socialLinks.ts',
    'src/components/ui/LuxuryOverlay.tsx',
    'src/components/shell/DailyWelcomeModal.tsx',
    'src/components/shell/FloatingSocialWidget.tsx',
    'src/components/shell/TabletNavRail.tsx',
    'src/components/demo/DashboardAnalyticsCharts.tsx',
    'src/components/demo/RoleOverviewStrip.tsx',
  ];

  for (const rel of phase15Files) {
    const content = read(rel);
    assert.ok(!/\blocalStorage\b/.test(content), `Direct localStorage forbidden in ${rel}`);
    assert.ok(!/<select[\s>]/i.test(content), `Native <select> forbidden in ${rel}`);
    assert.ok(!/<input[^>]*type=["']date["']/i.test(content), `Native date input forbidden in ${rel}`);
    assert.ok(!/L05/.test(content), `Excluded L05 reference found in ${rel}`);
  }

  console.log('PASS phase15Master.test.ts (Phase 15 + 15B)');
}

run();
