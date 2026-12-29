# AgriConnect

A mobile marketplace that connects farmers in Uganda directly with buyers. Farmers list their crops; buyers search, compare and message them, with no middleman taking a cut.

> **Status:** working demo build (Android). Without `EXPO_PUBLIC_API_URL` the app runs on mock data. The app is coded against the Node + Supabase backend in `backend/`, but that integration has not been run end to end yet. See [docs/STATUS.md](docs/STATUS.md).

## Features

- **Two roles:** Farmer and Buyer, each with its own home screen and quick actions
- **Listings:** crop, variety, quantity, price and quality grade (A/B/C), with photos and availability
- **Search and filters:** by crop, district, quality and price; sort by price or newest
- **Map view** of nearby listings
- **Chat** between buyer and farmer from any listing
- **Weather card** for the farmer's location
- Persistent login, onboarding flow, pull-to-refresh, empty states

## Tech stack

React Native (Expo SDK 54) · TypeScript · React Navigation · Zustand · TanStack Query · react-native-maps · i18next · Node.js + Supabase backend

## Run it

```bash
pnpm install
pnpm start
```

Demo accounts (mock mode / dev builds only): see [docs/DEMO_CREDENTIALS.md](docs/DEMO_CREDENTIALS.md). To use the real backend, follow [docs/SETUP.md](docs/SETUP.md).

## Project structure

```
src/
  screens/      15 screens (Home, Listings, Map, Chat, CreateListing, ...)
  components/   shared UI
  stores/       Zustand state
  api/          API client
  i18n/         translations
backend/        Node.js API + SQL migrations
docs/           setup, build and feature notes
```

## Roadmap

- Verify the app against a live backend (see STATUS)
- Translations for Lango and Luo
- Mobile money payments

Built by [Preston](https://github.com/jswithpreston).
