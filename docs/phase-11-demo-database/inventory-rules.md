# Phase 11 — Inventory & Fabric Stock Rules

1. **Readymade Stock Deduction:** Deducted atomically in `placeDemoOrderFromConfirmation` **only** when `!measurement_pending && payment_status === 'SIMULATED_SUCCESS'`. Unpaid or pending-quotation orders never lock or deduct stock.
2. **No Negative Stock:** Insufficient available stock (`stock_qty - reserved_qty < qty`) throws an explicit error and aborts the transaction before writing any records.
3. **Single Reversal on Cancel:** `cancelDemoOrder` reverses unconsumed readymade `sale_deduction` movements **once** via a matching `cancellation_reversal` entry. Duplicate cancellation attempts are rejected.
4. **Custom Fabric Consumption:** Custom tailoring orders deduct `required_yards * qty` from `fabric_stock` and append a `fabric_movements` `consumption` entry when payment is simulated as successful. Consumed fabric is **not** automatically restored on cancellation to reflect real workshop cutting realities.
5. **Manual Admin Adjustment:** `adjustDemoVariantStock` updates `variant_stock` and logs an `admin_adjustment` delta atomically.
6. **24-Hour Reset Recovery:** Automatic and manual resets wipe all temporary movements and restore baseline stock from read-only deployment catalog endpoints.
