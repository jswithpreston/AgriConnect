# AgriConnect setup

## 1. Run the app on mock data (no backend)

```bash
pnpm install
pnpm start          # then press "a" for Android, or scan the QR code with Expo Go
```

With `EXPO_PUBLIC_API_URL` unset the app uses built-in mock data. Demo accounts are listed in
[DEMO_CREDENTIALS.md](DEMO_CREDENTIALS.md) and only work in mock mode / development builds.

## 2. Run the backend

1. Create a [Supabase](https://supabase.com) project. In **SQL Editor**, run `backend/migrations.sql`
   (safe to re-run).
2. Optional, for photos: create a [Cloudinary](https://cloudinary.com) account.
3. Configure the server:
   ```bash
   cd backend
   cp .env.example .env
   # fill SUPABASE_URL, SUPABASE_SERVICE_KEY, JWT_SECRET (>= 32 random chars), CLOUDINARY_*
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"   # JWT_SECRET
   npm install
   npm run dev
   ```
   The server refuses to start if `JWT_SECRET` or the Supabase variables are missing.
4. Check `http://localhost:3000/health` returns `{"status":"ok","database":"up"}`.

The `SUPABASE_SERVICE_KEY` is a server-only secret. Never put it in the mobile app or in any `EXPO_PUBLIC_*` variable.

## 3. Point the app at the backend

Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL`:

| Where the app runs | URL |
| --- | --- |
| Android emulator | `http://10.0.2.2:3000/api` |
| Physical phone, same Wi-Fi | `http://<your-computer-LAN-IP>:3000/api` |
| Release build | an **https** URL of your deployed backend |

## 4. Verify end to end

Register a farmer, create a listing, add a photo, log in as a buyer, open the listing, message the farmer.
Backend checks: `cd backend && npm run typecheck && npm test`.

## Deploying the backend

Any Node 20 host works (Render, Railway, Fly.io): build `npm run build`, start `npm start`, set the same
variables as `.env` plus `NODE_ENV=production` and `CORS_ORIGINS` if you serve a web client.
The app sits behind a proxy-aware rate limiter (`trust proxy` = 1).
