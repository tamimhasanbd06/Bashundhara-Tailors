# Bashundhara Fabrics & Tailors — Permissions Matrix (RBAC)

Server-side RBAC is enforced on every protected API route via `requireStaff(req)`, `requireAdmin(req)`, and `readSessionFromRequest(req)` in `src/server/auth.ts`. Sessions travel via `HttpOnly; Secure; SameSite=None; Partitioned` cookie and are immediately revocable via `server-data/revoked_sessions.json` on logout.

| Capability / Endpoint | Guest | Customer (`C1`/`C2`) | Employee (`master`/`cutting`/`tailor`/`qc`/`cashier`/`delivery`) | Admin (`owner`/`manager`) |
| :--- | :---: | :---: | :---: | :---: |
| Public storefront (`/`, `/products`, `/fabrics`, `/pricing`, `/faq`, etc.) | Allow | Allow | Allow | Allow |
| `POST /api/auth/login` | Allow | Allow | Allow | Allow |
| `POST /api/auth/logout` | Allow | Allow | Allow | Allow |
| `GET /api/customer/portal` (own `customer_id`) | `401` | Allow | Allow (scoped query) | Allow (scoped query) |
| `GET /api/customer/portal?customerId=<other>` | `401` | **`403`** | Allow | Allow |
| `GET /api/erp/overview` | `401` | **`403`** | Allow | Allow |
| `POST /api/erp/orders` | `401` | **`403`** | Allow | Allow |
| `PATCH /api/erp/production` | `401` | **`403`** | Allow | Allow |
| `POST /api/erp/purchases` | `401` | **`403`** | Allow | Allow |
| `POST /api/erp/payments` | `401` | **`403`** | Allow | Allow |
| `POST /api/erp/expenses` | `401` | **`403`** | Allow | Allow |
| `POST /api/erp/bank` (reconcile / transfer) | `401` | **`403`** | Allow | Allow |
| `POST / PATCH /api/erp/employees` | `401` | **`403`** | **`403`** | **Allow** |
| `POST /api/employees` (legacy) | `401` | **`403`** | **`403`** | `410` (redirects to `/api/erp/employees`) |

## CSRF & Mutation Protection
- State-changing cookie-authenticated requests (`POST`, `PUT`, `PATCH`, `DELETE`) require either an `X-Requested-With` header or a matching `Origin` / `Host` (`X-Forwarded-Host`).
- Login JSON response omits any JS-readable token copy (`auth_mode: "httpOnly_cookie"`).
