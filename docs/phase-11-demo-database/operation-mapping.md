# Phase 11 — Operation-to-Module Verification Matrix

| Module / Operation | UI Entry Point | Demo DB Service | Stores Touched | Domain Event | Status |
|---|---|---|---|---|---|
| Place Confirmed Order | `CommerceCheckoutSection.tsx` | `placeDemoOrderFromConfirmation` | `customers`, `orders`, `order_items`, `payments`, `invoices`, `variant_stock`, `stock_movements`, `fabric_stock`, `fabric_movements`, `measurement_quotations`, `notifications`, `activity_logs` | `ORDER_CREATED` / `ORDER_CONFIRMED` | Verified (unit + build) |
| Retry Simulated Payment | Service API | `recordSimulatedPaymentAttempt` | `payments`, `orders`, `invoices` | `PAYMENT_SIMULATED` / `PAYMENT_FAILED` | Verified (TEST 04) |
| Customer Orders & Invoice | `CustomerCommercePanel.tsx` | `useDemoDb().snapshot` | `orders`, `invoices`, `order_status_history` | Subscribes to all | Verified (build + UI) |
| Cancel Order & Reverse Stock | `DemoLiveOverviewPanel.tsx` | `cancelDemoOrder` | `orders`, `variant_stock`, `stock_movements`, `activity_logs` | `ORDER_CANCELLED` | Verified (TEST 05) |
| Assign Employee | `DemoLiveOverviewPanel.tsx` | `assignDemoEmployee` | `orders`, `assignments`, `notifications` | `EMPLOYEE_ASSIGNED` | Verified (TEST 03) |
| Advance Production Stage | `DemoLiveOverviewPanel.tsx`, `EmployeeDemoQueuePanel.tsx` | `updateDemoProductionStage` | `orders`, `order_status_history`, `assignments`, `notifications` | `PRODUCTION_UPDATED` | Verified (TEST 03) |
| Approve Measurement Quote | `DemoLiveOverviewPanel.tsx` | `approveDemoMeasurementQuotation` | `measurement_quotations`, `orders` | `MEASUREMENT_APPROVED` | Verified (build) |
| Add Temporary Demo Product | `DemoLiveOverviewPanel.tsx` | `addDemoCustomProduct` | `custom_products`, `variant_stock` | `PRODUCT_UPDATED`, `STOCK_CHANGED` | Verified (Live Chromium + Tab 2!) |
| Override Existing Product | Service API | `upsertDemoProductOverride` | `product_overrides` | `PRODUCT_UPDATED` | Verified (TEST 06) |
| Adjust Variant Stock | Service API | `adjustDemoVariantStock` | `variant_stock`, `stock_movements` | `STOCK_CHANGED` | Verified (TEST 06) |
| Catalog Live Overlay | `ReadymadeCatalogSection.tsx` | `useDemoDb().snapshot` | Reads `product_overrides`, `custom_products`, `variant_stock` | Auto-updates cross-tab | Verified (Live Chromium Tab 2!) |
| Validate Demo Integrity | `DemoDataManagementPanel.tsx` | `validateDemoIntegrity` | Read-only across all stores | None | Verified (Live Chromium + TEST 09!) |
| Export Sanitized Report | `DemoDataManagementPanel.tsx` | `exportSanitizedDemoReport` | Read-only across summary/orders/payments | None | Verified (TEST 09) |
| Manual / 24h Auto Reset | `DemoDataManagementPanel.tsx`, `DemoDbProvider.tsx` | `executeDemoReset`, `ensureDemoCycleReady` | Clears 22 Category B stores + rewrites `meta` | `DEMO_RESET` | Verified (Live Chromium + TEST 09!) |
