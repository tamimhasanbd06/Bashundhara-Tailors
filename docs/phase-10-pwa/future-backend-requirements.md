# Future Backend Requirements

When moving beyond the current read-only/JSON demo environment:

1. **Durable Push Subscriptions:** Add a database table (`push_subscriptions`) storing `user_id`, `endpoint`, `p256dh`, `auth`, `prefs`, and `updated_at`, plus authenticated `POST/DELETE /api/notifications/subscriptions` routes.
2. **VAPID Credentials:** Generate a real key pair and configure `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT` as environment secrets (never commit private keys).
3. **Notification Dispatch:** Trigger Web Push server-side (e.g., via `web-push` package) on verified order status changes and fitting reminders; prune `404`/`410` expired endpoints.
4. **Live Payments:** Wire real gateway credentials only after owner authorization; current Phase 09B simulation guard remains fail-closed.
5. **External Database:** If moving off JSON deployment catalog, migrate through the existing adapter/repository boundaries without weakening RBAC.
