# Phase 11 — Progress Checklist

- [x] Discover existing modules, `CustomSelect` interface, catalog endpoints, and server boundaries
- [x] Update `.env.example` and `src/services/localStorageStore.ts` with Phase 11 metadata/sync keys
- [x] Build `src/lib/demo-db/` core engine (12 files: config, schema, types, validation, calculations, events, sync, database, seed, reset, services, barrel)
- [x] Build `src/components/demo/` UI panels (4 files: `DemoDbProvider`, `DemoDataManagementPanel`, `DemoLiveOverviewPanel`, `EmployeeDemoQueuePanel`)
- [x] Fix `CustomSelect` prop signatures (`label`, `labelBn`, `placeholderBn`) and Order Status Distribution bar row alignment
- [x] Mount `DemoDbProvider` in `ClientAppShell.tsx`
- [x] Mirror confirmed orders from `CommerceCheckoutSection.tsx` (preserving server RBAC & `402`/`409` payment gates)
- [x] Connect `CustomerCommercePanel.tsx` to live demo orders & printable `DEMO — NOT A REAL TRANSACTION` invoices
- [x] Mount `DemoLiveOverviewPanel` and `DemoDataManagementPanel` inside authorized `AdminDashboardSection.tsx`
- [x] Mount `EmployeeDemoQueuePanel` inside authorized `EmployeeDashboardSection.tsx`
- [x] Overlay `productOverrides` and `customProducts` in `ReadymadeCatalogSection.tsx`
- [x] Create and pass `src/tests/phase11DemoDb.test.ts` (TEST 01–TEST 10)
- [x] Pass `compile_applet` (`next build`) and `lint_applet` (`tsc --noEmit`)
- [x] Verify real IndexedDB (`23` stores), cross-tab sync, reload persistence, integrity check, manual reset, and `0px` responsive overflow (`320–1920px`) in headless Chromium
- [x] Capture and visually inspect screenshots under `docs/phase-11-demo-database/screenshots/`
- [x] Write all 15 Phase 11 reports under `docs/phase-11-demo-database/`
