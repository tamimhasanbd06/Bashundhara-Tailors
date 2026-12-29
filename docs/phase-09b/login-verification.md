# Phase 09B — Three-Role Login Verification

## UI Simplification (`src/components/account/LoginPageSection.tsx` & `src/views/LoginPage.tsx`)
- Centered luxury ivory/midnight-forest/champagne-gold authentication card (`max-w-[440px]`).
- Default role group changed to **`customer`** on `/login`.
- Accessible `role="tablist"` with exactly three tabs:
  1. **গ্রাহক / Customer** (default)
  2. **কর্মচারী / Employee**
  3. **অ্যাডমিন / Admin**
- Only **one active form panel** (`role="tabpanel"`) is rendered at any time.
- Switching tabs immediately clears `password`, resets `showPassword` to `false`, and clears previous `error`.
- Password visibility toggle uses a `42×42px` accessible button with localized `aria-label`.
- Removed clutter: marketing paragraphs, internal file-name jargon (`auth-users.json`, `login.json`), and hardcoded demo password / quick-fill cards.

## Preserved Security Controls
- Real server-side authentication via `POST /api/auth/login` with `credentials: 'include'`.
- `roleGroup` is sent to the backend for strict role-tab matching.
- Rate-limiting (`429`) mapped to localized user-friendly copy via `localizeApiError`.
- Existing `HttpOnly` cookie session, server-side `jti` revocation on logout, and RBAC redirect guard (`resolvePostLoginTarget`) preserved untouched.
- If a user is already authenticated, a clean compact card offers Dashboard navigation or Sign Out without exposing credentials.
