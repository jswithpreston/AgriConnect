# Project status

Last updated after the full audit and fix pass (Dec 2026). Nothing here has been run on a device or against a live
Supabase project yet: type-checks and backend unit tests pass, but end-to-end behaviour is unverified.

## Done
- Backend: env validation (no fallback secrets), zod validation on every route, whitelisted updates, ownership checks,
  UUID-validated filters, atomic view counter, fixed `/trending` route order, role-aware one-per-listing conversations,
  unread counts, pagination, upload limits, helmet / CORS allowlist / rate limits, RLS enabled, DB health check,
  graceful shutdown, 10 supertest/vitest tests, CI.
- Frontend: API layer talks to the backend (mock mode behind `EXPO_PUBLIC_USE_MOCKS` / unset API URL), auth-driven
  navigation with store hydration, token in SecureStore, real chat identity and per-listing conversations, create-listing
  mutation with photo picker, i18n wired (English), accessibility props, typed navigation params.
- Hygiene: Google Maps key moved out of git (`app.config.js`), `.gitignore` fixed, stale docs and tracked junk removed.

## Do yourself (cannot be done from code)
- **Rotate the Google Maps key** that was committed to git history, then restrict the new one (see APK_BUILD_GUIDE).
- Create the Supabase project, run `backend/migrations.sql`, fill `backend/.env`, deploy the backend over HTTPS (VPS-ready: `docs/DEPLOY_VPS.md`; the Docker image is built in CI but has not been run on a real server).
- Set `EXPO_PUBLIC_API_URL` and `GOOGLE_MAPS_API_KEY` as EAS variables.
- Run the end-to-end checklist in SETUP.md and fix whatever it turns up.

## Not built yet
- Strings still hardcoded in Home, Search, Map, Weather screens and shared components; Lango and Luo translations.
- Profile edit, language picker and notification toggle (still "coming soon" alerts); edit/delete listing UI.
- Map and weather use real GPS (`expo-location` is installed but unused); map pins are not fetched from listings.
- Real-time chat (polling only), push notifications, token refresh/revocation, OTP phone verification.
- Mobile money payments, orders, ratings/reviews, favourites, offline support.
- Frontend tests, ESLint/Prettier.
