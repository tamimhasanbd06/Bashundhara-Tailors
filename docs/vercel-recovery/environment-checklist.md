# Phase 09A — Environment Variable Checklist

Never commit or print secret values. Set secrets only in platform environment settings.

| Variable | Local Development | Vercel Preview | Vercel Production | Purpose |
| --- | --- | --- | --- | --- |
| `APP_MODE` | optional (`demo`) | `demo` | `demo` (until durable DB exists) | Enables demo mode banner/guards and demo auth accounts |
| `PAYMENT_MODE` | `simulation` | `simulation` | `simulation` | Explicit simulated payment mode |
| `BT_ENABLE_DEMO_SEED` | optional (`true`) | `true` (if demo login needed) | unset unless demo login desired | Seeds salted scrypt demo login accounts in memory/private file |
| `BT_SESSION_SECRET` | optional (ephemeral fallback) | required (>=16 chars) | required (>=16 chars) | Signs `HttpOnly` session cookies consistently across invocations |
| `BT_STORAGE_MODE` | unset (uses `local_json_fs`) | unset (`VERCEL` auto-selects memory) | unset (`VERCEL` auto-selects memory) | Optional override (`memory`) to simulate read-only mode locally |
| `NEXT_PUBLIC_DEMO_MODE` | optional (`true`) | `true` | `true` (while in demo mode) | Shows demo credential helper UI safely |
| `NEXT_PUBLIC_SITE_URL` | optional | optional (`VERCEL_URL` fallback) | recommended canonical HTTPS URL | Canonical URL, OpenGraph, and JSON-LD metadata |
| `NEXT_PUBLIC_DATA_ADAPTER` | optional | optional | optional | Existing adapter selector |
| `NEXT_PUBLIC_DATA_SOURCE` | optional | optional | optional | Existing data source selector |
| `NEXT_PUBLIC_FRAPPE_BASE_URL` | optional | optional | optional | Only if external Frappe backend is later connected |
| `SESSION_SECRET` | legacy placeholder | optional | optional | Preserved from original `.env.example` |
