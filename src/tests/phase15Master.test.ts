import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { getSocialChannels, sanitizeSocialUrl } from '../config/socialLinks';
import { getLocalDateKey, shouldShowDailyWelcome } from '../components/shell/DailyWelcomeModal';
import { buildDonutArcs } from '../components/demo/DashboardAnalyticsCharts';
import { STORAGE_KEYS } from '../services/localStorageStore';

const ROOT = process.cwd();

function read(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function run() {
  // 1. Daily welcome date-key & once-per-day gating
  const sampleDate = new Date(2027, 0, 5, 9, 30, 0);
  assert.equal(getLocalDateKey(sampleDate), '2027-01-05');
  assert.equal(shouldShowDailyWelcome(null, '2027-01-05'), true);
  assert.equal(shouldShowDailyWelcome('2027-01-04', '2027-01-05'), true);
  assert.equal(shouldShowDailyWelcome('2027-01-05', '2027-01-05'), false);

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

  // 3. SVG donut arc helper handles zero totals and preserves circumference sum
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

  // 4. Phase 15 storage keys exist inside centralized localStorageStore
  assert.equal(STORAGE_KEYS.dailyWelcomeDismissedDate, 'bt.welcome.dismissed.date.v1');
  assert.equal(STORAGE_KEYS.tabletRailExpanded, 'bt.tablet.rail.expanded.v1');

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

  // 6. Governance & hygiene checks across all Phase 15 new/modified UI modules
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

  // 7. TabletNavRail must use isStaffRole helper instead of invalid 'staff' literal
  const tabletNav = read('src/components/shell/TabletNavRail.tsx');
  assert.ok(tabletNav.includes('isStaffRole(session.role)'), 'TabletNavRail must use isStaffRole');
  assert.ok(!tabletNav.includes("session.role === 'staff'"), 'TabletNavRail must not compare invalid staff role');

  console.log('PASS phase15Master.test.ts');
}

run();
