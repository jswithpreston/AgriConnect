# Deploying the backend on a VPS

The backend ships as a Docker image (`backend/Dockerfile`). `backend/docker-compose.yml` runs it behind Caddy,
which gets and renews HTTPS certificates automatically. Nothing here needs doing until you are ready to go live.

## Before you start
- A Linux VPS (Ubuntu 22.04/24.04, 1 GB RAM is enough) with a public IP.
- A domain or subdomain, e.g. `api.yourdomain.com`, with an **A record** pointing at the VPS IP.
- A Supabase project with `backend/migrations.sql` already run, and the URL + service-role key (see [SETUP.md](SETUP.md)).
- Optional: Cloudinary keys for photo uploads.

## 1. Prepare the server (once)
```bash
# as root, or with sudo
adduser deploy && usermod -aG sudo deploy
# copy your SSH key to `deploy`, then disable password and root SSH login in /etc/ssh/sshd_config
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw enable
curl -fsSL https://get.docker.com | sh && usermod -aG docker deploy
```
Only ports 22, 80 and 443 should be open. The API port (3000) is never exposed publicly; Caddy reaches it on the Docker network.

## 2. Get the code and configure it
```bash
su - deploy
git clone https://github.com/jswithpreston/AgriConnect.git && cd AgriConnect/backend
cp .env.example .env
nano .env
```
In `.env` set `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `NODE_ENV=production`, the Cloudinary values if used, and a
`JWT_SECRET` generated with:
```bash
openssl rand -hex 48
```
Then tell Caddy your domain:
```bash
echo "API_DOMAIN=api.yourdomain.com" > .env.compose
chmod 600 .env
```
`.env` holds secrets and is git-ignored: never commit it.

## 3. Start it
```bash
docker compose --env-file .env.compose up -d --build
docker compose ps                 # api should become "healthy"
docker compose logs -f api        # a missing variable is reported here by name
curl https://api.yourdomain.com/health    # {"status":"ok","database":"up",...}
```
The first HTTPS request can take a few seconds while Caddy obtains the certificate (DNS must already resolve).

## 4. Point the app at it
```bash
eas env:create --name EXPO_PUBLIC_API_URL --value https://api.yourdomain.com/api --environment production --visibility plaintext
```
Then build (`eas build --platform android --profile production`). Also set `GOOGLE_MAPS_API_KEY` (new, restricted key).

## Operating it
- **Update:** `cd AgriConnect && git pull && cd backend && docker compose --env-file .env.compose up -d --build`
- **Logs:** `docker compose logs --tail 200 api`
- **Restart / stop:** `docker compose restart api` / `docker compose down`
- **Rotate the JWT secret:** change it in `.env`, `docker compose up -d`. Everyone is logged out (tokens become invalid).
- **Monitoring:** point a free uptime check (UptimeRobot, Better Stack) at `https://api.yourdomain.com/health`; it returns 503 when the database is unreachable.
- **Backups:** the data lives in Supabase, not on the VPS. Enable its automatic backups (paid plans) or schedule `pg_dump`.
- **Security updates:** `sudo apt install unattended-upgrades`, and rebuild the image now and then to pick up base-image patches.
- **Behind a different proxy?** The app trusts exactly one proxy hop (`trust proxy = 1`) for rate limiting. Caddy is one hop; if you add a CDN or load balancer in front, update `app.set('trust proxy', ...)` in `backend/src/app.ts`.

## Troubleshooting
| Symptom | Likely cause |
| --- | --- |
| `api` keeps restarting | Missing/weak env var: `docker compose logs api` names it. `JWT_SECRET` must be 32+ chars and not start with `your-`. |
| Caddy can't get a certificate | DNS A record not pointing at the VPS yet, or ports 80/443 blocked. |
| `/health` says `"database":"down"` | Wrong `SUPABASE_URL`/key, or `migrations.sql` not run. |
| App can't connect | `EXPO_PUBLIC_API_URL` must be `https://…/api` and set at build time; rebuild after changing it. |
