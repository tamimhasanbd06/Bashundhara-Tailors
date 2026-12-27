# Bashundhara Fabrics & Tailors — Route Inventory

Total Next.js App Router entries discovered in `src/app/` (verified against production build: 62 generated routes including SSG product slugs and dynamic API handlers).

## Public Storefront & Info Pages
| Route | File | Type | Notes |
| :--- | :--- | :--- | :--- |
| `/` | `src/app/page.tsx` | Static | HomePage with restored `21:9` sand-ivory banner (`max-w-[1400px]`), 8 core garments, featured designs, fabrics, 4-step order flow, FAQ |
| `/products` | `src/app/products/page.tsx` | Static | Garment catalog |
| `/products/[slug]` | `src/app/products/[slug]/page.tsx` | SSG | Product detail pages (16 generated paths) |
| `/fabrics` | `src/app/fabrics/page.tsx` | Static | Fabric catalog & color swatches |
| `/pricing` | `src/app/pricing/page.tsx` | Static | Tailoring wage & pricing schedule |
| `/custom-order` | `src/app/custom-order/page.tsx` | Static | Multi-step custom tailoring configurator |
| `/measure` | `src/app/measure/page.tsx` | Static | Online & in-shop measurement input (no `L05`) |
| `/measurement-guide` | `src/app/measurement-guide/page.tsx` | Static | Measurement reference guide |
| `/cart` | `src/app/cart/page.tsx` | Static | Shopping bag |
| `/checkout` | `src/app/checkout/page.tsx` | Static | Order confirmation & advance flow |
| `/confirmation` | `src/app/confirmation/page.tsx` | Static | Order receipt confirmation |
| `/track-order` | `src/app/track-order/page.tsx` | Static | Order tracking lookup |
| `/gallery` | `src/app/gallery/page.tsx` | Static | Visual garment gallery |
| `/about` | `src/app/about/page.tsx` | Static | Brand profile & verified area info |
| `/contact` | `src/app/contact/page.tsx` | Static | Branch contacts & verification notes |
| `/faq` | `src/app/faq/page.tsx` | Static | Searchable FAQ (no `L05`) |
| `/privacy-policy` | `src/app/privacy-policy/page.tsx` | Static | Draft privacy policy |
| `/return-policy` | `src/app/return-policy/page.tsx` | Static | Draft alteration/return policy |
| `/terms` | `src/app/terms/page.tsx` | Static | Draft terms & conditions |

## Authentication, Error & Role Portals
| Route | File | Access | Notes |
| :--- | :--- | :--- | :--- |
| `/login` | `src/app/login/page.tsx` | Public | Shared login form with Admin / Employee / Customer entries, full password support, `HttpOnly` cookie session |
| `/account` | `src/app/account/page.tsx` | Customer | Orders, wearers, measurements, addresses, profile + live `CustomerServerPanel` |
| `/admin` | `src/app/admin/page.tsx` | Admin | Full 14-tab server-backed `ErpWorkspace` including Employee CRUD |
| `/employee` | `src/app/employee/page.tsx` | Staff | 14-tab `ErpWorkspace` (Employee management mutations blocked server-side with `403`) |
| `/desk` | `src/app/desk/page.tsx` | Staff | Shop-floor measurement, roll & payment desk |
| `/forbidden` | `src/app/forbidden/page.tsx` | Public | Shared `GlobalErrorView kind="403"` |
| `404` / `500` | `src/app/not-found.tsx`, `src/app/error.tsx`, `src/app/global-error.tsx` | Public | Shared error experience |

## API Route Handlers (`src/app/api/`)
| Endpoint | Auth Guard | Purpose |
| :--- | :--- | :--- |
| `GET /api/health` | Public | Health check & seed counts |
| `POST /api/auth/login` | Public | Verify salted `scrypt` password in private `server-data/login.json`, issue `HttpOnly` cookie (no JS token copy) |
| `POST /api/auth/logout` | Any | Revoke token `jti` in `revoked_sessions.json` and clear cookie |
| `GET /api/auth/me` | Optional | Return current authenticated user or `null` |
| `GET /api/customer/portal` | Auth (`customer` scoped) | Own orders, jobs, invoices, receipts, dues (`403` for cross-customer query) |
| `GET /api/erp/overview` | `requireStaff` | All 14 JSON tables + server-calculated financial/KPI summary |
| `POST /api/erp/orders` | `requireStaff` | Order creation, stock deduction, invoice, production job, advance receipt (`WAL` + idempotent) |
| `PATCH /api/erp/production` | `requireStaff` | Advance production job stage & linked order status (`WAL`) |
| `POST /api/erp/purchases` | `requireStaff` | Supplier challan receipt, stock increment, immediate payment debit (`WAL` + idempotent) |
| `POST /api/erp/payments` | `requireStaff` | Customer receipt / supplier payout with overpayment & balance guards (`WAL` + idempotent) |
| `POST /api/erp/expenses` | `requireStaff` | Operating expense entry & bank/cash debit (`WAL` + idempotent) |
| `POST /api/erp/bank` | `requireStaff` | Reconciliation toggle & inter-account transfer (`WAL` + idempotent) |
| `POST / PATCH /api/erp/employees` | `requireAdmin` | Employee creation/role/status/salary + hashed `login.json` sync |
| `GET /api/accounting/summary` | Legacy | Legacy summary endpoint |
| `GET /api/catalog` | Legacy | Legacy catalog endpoint |
| `GET /api/suppliers` | Legacy | Legacy suppliers endpoint |
| `GET /api/bank` | Legacy | Legacy bank endpoint |
| `GET / POST /api/employees` | `requireStaff` / `requireAdmin` | Hardened legacy route (`POST` returns `410` guiding to `/api/erp/employees`) |
