# Manifest Validation Report

Verified against live production response `GET http://127.0.0.1:3011/manifest.webmanifest` and unit test `src/tests/phase10Pwa.test.ts`.

- HTTP Status: `200`
- `Content-Type`: `application/manifest+json; charset=utf-8`
- `Cache-Control`: `public, max-age=3600, must-revalidate`
- Identity: `id: "/"`, `name: "Bashundhara Fabrics & Tailors"`, `short_name: "Bashundhara"`, `lang: "bn"`, `dir: "ltr"`
- Launch: `start_url: "/"`, `scope: "/"`, `display: "standalone"`, `display_override: ["window-controls-overlay", "standalone", "minimal-ui"]`
- Branding: `theme_color: "#0f3d2e"`, `background_color: "#f5efe6"`
- Icons: 15 manifest entries (11 standard `any` sizes `48..512`, `maskable` `192/512`, `monochrome` `192/512`) + `apple-touch-icon.png` (`180x180`) + `badge-96x96.png` (`96x96`) + `icon.svg`.
- Shortcuts: 5 same-origin shortcuts (`/readymade`, `/custom-tailoring`, `/fabrics`, `/cart`, `/account`) with `96x96` PNG icons.
- Asset HTTP check: **23 / 23 icons returned HTTP `200`** (0 failed). PNG magic header and exact pixel dimensions verified in `phase10Pwa.test.ts`.
