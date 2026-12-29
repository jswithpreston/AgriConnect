# AgriConnect API

Node 20 · Express · Supabase (Postgres) · Cloudinary · JWT. Setup: see [../docs/SETUP.md](../docs/SETUP.md).

```bash
npm install && npm run dev      # nodemon + ts-node
npm run typecheck && npm test   # tsc + vitest (Supabase is mocked)
npm run build && npm start      # production
```

## Security model
- All input is validated with zod; unknown/extra fields are stripped (no mass assignment).
- JWT (HS256, `JWT_EXPIRES_IN`, default 7d). The server will not boot without a strong `JWT_SECRET`.
- helmet, CORS allowlist (`CORS_ORIGINS`), rate limiting (300 req/15 min per IP; 20 for login/register/change-password), 100kb body limit.
- Uploads: jpeg/png/webp only, 5MB, max 8 images per listing.
- The API uses the Supabase **service-role key**, so authorization is enforced here. RLS is enabled on every table with no
  public policies, so the anon key can read nothing.

## Endpoints (`/api`)
| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| POST | /auth/register, /auth/login | – | 201/200 `{ user, token }`; duplicate phone → 409 |
| GET | /auth/me | ✓ | |
| POST | /auth/change-password | ✓ | |
| GET | /users/districts | – | |
| GET/PUT/DELETE | /users/me | ✓ | PUT is whitelisted; DELETE removes the account and its listings |
| POST | /users/me/avatar | ✓ | multipart field `image` |
| GET | /users/:id | – | public profile, no phone number |
| GET | /listings | – | filters: crop, quality, district, minPrice, maxPrice, isAvailable, sortBy; `limit` (≤100), `offset` |
| GET | /listings/trending, /listings/farmer/:farmerId, /listings/:id | – | |
| POST | /listings | farmer | |
| PUT/DELETE | /listings/:id | owner | |
| POST | /listings/:id/image | owner | multipart field `image` |
| GET | /chat/conversations | ✓ | newest message + unread count |
| POST | /chat/conversations | ✓ | `{ otherUserId, listingId? }`; one per farmer/buyer/listing |
| GET | /chat/conversations/:id/messages | participant | marks the other party's messages read |
| POST | /chat/messages | participant | `{ conversationId, text }` |

Health: `GET /health` (checks the database).
