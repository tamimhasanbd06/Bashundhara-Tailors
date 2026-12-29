# Platform Support Matrix

| Capability | Android Chrome / Edge | iOS Safari | Desktop Chrome / Edge | Desktop Firefox / Safari |
| --- | --- | --- | --- | --- |
| Install prompt (`beforeinstallprompt`) | Supported | Manual (`Share → Add to Home Screen`) | Supported | Manual / limited |
| Standalone launch & manifest icons | Full (`any` + `maskable`) | Supported (`apple-touch-icon.png`) | Full | Partial |
| Service Worker & offline fallback | Supported | Supported (subject to iOS quota) | Supported | Supported |
| App Badging API (cart count) | Supported (installed) | iOS 16.4+ (installed) | Supported | Limited / graceful no-op |
| Web Share API | Native share sheet | Native share sheet | Partial → Copy Link fallback | Copy Link fallback |
| Background Sync (public catalog) | Supported | Unsupported (graceful no-op) | Supported | Unsupported (graceful no-op) |
| Web Push (when VAPID + DB added) | Supported | iOS 16.4+ (installed only) | Supported | Supported |

*Note: Physical Android and iOS device hardware tests remain unverified in this environment; browser emulation was verified via headless Chromium.*
