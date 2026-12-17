# AgriConnect

A mobile marketplace that connects farmers in Uganda directly with buyers. Farmers list their crops; buyers search, compare and message them, with no middleman taking a cut.

> **Status:** working demo build (Android). Data is mocked so anyone can try it without a backend. A Node + Supabase backend is in `backend/`.

## Features

- **Two roles:** Farmer and Buyer, each with its own home screen and quick actions
- **Listings:** crop, variety, quantity, price and quality grade (A/B/C), with photos and availability
- **Search and filters:** by crop, district, quality and price; sort by price or newest
- **Map view** of nearby listings
- **Chat** between buyer and farmer from any listing
- **Weather card** for the farmer's location
- Persistent login, onboarding flow, pull-to-refresh, empty states

## Tech stack

React Native (Expo SDK 54) · TypeScript · React Navigation · Zustand · TanStack Query · React Hook Form · react-native-maps · i18next · Node.js + Supabase backend

## Run it

```bash
npm install
npx expo start
```

Demo accounts: `farmer@demo.com` / `demo123` and `buyer@demo.com` / `demo123` (or tap the one-tap login buttons).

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

- Connect the app to the live backend
- Translations for Lango and Luo
- Mobile money payments

Built by [Preston](https://github.com/jswithpreston).
