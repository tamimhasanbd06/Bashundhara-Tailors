# Phase 09C — Real Chromium Browser & Screenshot Verification

**Engine:** Headless Chromium (`/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell`) via `playwright-core`  
**Target:** Local server `http://127.0.0.1:3000`  
**Viewports tested for horizontal overflow:** `320, 360, 375, 390, 414, 430, 768, 1024, 1366, 1440, 1920, 2560px`

## Summary Results
- **Console errors:** `0`
- **Uncaught page errors:** `0`
- **Failed HTTP requests (`>=400`, excluding guest auth probe):** `0`
- **Horizontal overflows across all 12 viewports** (`/`, `/readymade`, `/custom-tailoring`, `/login`, `/cart`, `/commerce-checkout`, `/track-order`): **`0`**
- **Mobile header height:** `57px` (`320px`/`390px`), `70px` (`768px`), `73px` (`1440px`)
- **Mobile bottom nav (after fix):** `59px` single horizontal 5-tab row (`হোম · রেডিমেড · কাস্টম · ব্যাগ · অ্যাকাউন্ট`), zero ellipsis even at `320px`; hidden (`0` tabs) on `/login` and `/commerce-checkout`.

## Functional Flows Verified in Real Browser
- **Readymade catalog (`/readymade`):** `56` images rendered, `0` broken, `28` unique designs displayed (`সকল (28)`).
- **Readymade detail (`/readymade/royal-forest-cotton-panjabi`):** `9` images rendered, `0` broken, sticky `এখনই কিনুন` bar positioned cleanly above global bottom nav.
- **Custom tailoring (`/custom-tailoring`, after fix):** `5/5` country hero images loaded cleanly (`fab_bd_jamdani.webp`, `fab_eg_giza.webp`, `fab_it_wool120.webp`, `fab_jp_twill.webp`, `fab_in_brocade.webp`), `0` broken, mobile step bar docked cleanly at `bottom-[59px]`.
- **Checkout & simulated bKash payment (`/commerce-checkout`):**
  - Global mobile bottom nav hidden (`bottomNavHidden: true`).
  - `অর্ডার নিশ্চিত করুন` button **disabled** before payment (`confirmBefore: true`).
  - Selected `bKash` → clicked `পেমেন্ট শুরু করুন` → simulation card showed `SIM-BKSH-FA38D56A`, `৳২,৯৩০`, no PIN/OTP inputs.
  - Clicked `সফল পেমেন্ট সিমুলেট করুন` → `SIMULATED_SUCCESS` toast appeared and `অর্ডার নিশ্চিত করুন` **enabled** (`disabled: false`, `hasSimBadge: true`).
- **3-role login (`/login`):**
  - Default active tab: `Customer` (`aria-selected="true"`).
  - Visible `[role="tabpanel"]` count: `1`.
  - Switching to `Admin` / `Employee` cleared entered password (`pwCleared: true`).
- **BN/EN toggle:** Switched `bn` → `en`, updated cookie/storage, persisted across reload (`home-desktop-1440.png` and `login-mobile-390.png` verified in English).

## Bugs Caught & Fixed During Browser Inspection
1. Mobile bottom `<nav>` stacked vertically (`265px` tall) due to missing `.grid-cols-5` in stale dev CSS → switched to `flex flex-row items-stretch` + `flex-1 min-w-0` and cleared `.next`.
2. `পোশাক বানান` truncated on `320px` bottom nav → shortened to `কাস্টম`.
3. `5` broken `<img>` tags on `/custom-tailoring` Step 1 country cards (`hero_image` missing in JSON) → attached real local fabric images in API and client fallback.
4. Mobile sticky bar on `/custom-tailoring` overlapped global bottom nav → offset to `bottom-[59px]`.

## Captured Screenshots (`docs/phase-09c/screenshots/`)
- `home-mobile-320.png`
- `home-mobile-390.png`
- `home-en-mobile-390.png`
- `home-tablet-768.png`
- `home-desktop-1440.png`
- `readymade-mobile-390.png`
- `readymade-detail-mobile-390.png`
- `tailoring-mobile-390.png`
- `checkout-mobile-390.png`
- `payment-panel-mobile-390.png`
- `payment-sim-mobile-390.png`
- `payment-success-mobile-390.png`
- `login-mobile-390.png`
- `login-bn-mobile-390.png`

*Note: The circular `N` badge in the bottom-left corner of dev screenshots is the Next.js development overlay indicator and is absent from production builds.*
