# Phase 09B — Translation Coverage

## Dictionary Parity Verification
Verified programmatically by `src/services/__tests__/phase09b.test.ts` (assertion across every section and key in `I18N_DICT`):
- **Total balanced `bn`/`en` dictionary entries:** **`173`**
- **Missing Bengali entries:** `0`
- **Missing English entries:** `0`

## Sections Covered in `I18N_DICT` (`src/services/i18n.ts`)
- `nav` — Public navigation, portals, skip-to-content, return home
- `headings` — Storefront & ERP dashboard section titles
- `actions` — Save, submit, cancel, refresh, retry, close, print, add, logout, language switch
- `forms` — Identifier, password, customer, garment, fabric, color, qty, discount, advance, date
- `placeholders` — Search and input placeholders
- `tables` — ERP and order table headers
- `statuses` — Production & payment status labels
- `notifications` — Loading, saved, network error, demo edition notices, toast dismissal
- `invoices` — Invoice, receipt, subtotal, discount, tax, totals, simulation note
- `reports` — Revenue, COGS, gross/net profit, payables, inventory, cash/bank, payroll
- `mobileNav` *(new in 09B)* — `home`, `readymade`, `tailoring`, `bag`, `account`
- `login` *(new in 09B)* — 3-role tab labels, role hints, placeholders, validation, session controls, footer note
- `payment` *(new in 09B)* — Simulation banner, 4 payment groups, bank selector, cash notice, status labels, retry/cancel controls, receipt print labels, ephemeral storage notice, showroom pending quotation notice

## API Error Localization
`localizeApiError()` handles 12+ backend error patterns cleanly in both Bengali and English. Note: legacy Bengali-only strings inside older static components (`CheckoutPageSection.tsx` legacy quotation view and parts of ERP seed descriptions) remain bilingual-partial and can be expanded incrementally if requested.
