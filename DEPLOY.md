# Free deployment guide

| Part | Service | Free plan limits |
|---|---|---|
| Django API | **Render** (web service) | 512 MB RAM, 750 h/month, **sleeps after 15 min idle** (first visit then takes ~30–60 s) |
| PostgreSQL | **Neon** | about 0.5 GB, no expiry, no card |
| Product photos | **Cloudflare R2** | 10 GB storage, no egress fees |
| React frontend | **Vercel** | static hosting + proxy of `/api` to Render |

Why Vercel for the frontend: it proxies `/api`, `/admin` and `/media` to Render under the
**same domain** as the shop. The login cookie then stays first-party, which Safari on iPhone
requires, and no CORS setup is needed in the browser.

Check each provider's pricing page: free limits change often.

---

## 1. Database — Neon

1. Create a project at <https://neon.tech> (region: Frankfurt, close to Algeria).
2. Copy the **connection string**. It looks like
   `postgresql://user:password@ep-xxx.eu-central-1.aws.neon.tech/neondb?sslmode=require`.
   Keep `?sslmode=require`.

## 2. Photos — Cloudflare R2

1. Cloudflare dashboard → **R2** → *Create bucket* (e.g. `boutique-media`).
2. In the bucket's **Settings → Public access**, enable the `r2.dev` subdomain (or connect your own
   domain). Note the host, e.g. `pub-1234abcd.r2.dev`.
3. **R2 → Manage API tokens → Create token** with *Object Read & Write* on this bucket. Note the
   *Access Key ID*, the *Secret Access Key* and the S3 endpoint
   `https://<account_id>.r2.cloudflarestorage.com`.

> If you skip R2, photos uploaded from the dashboard are **lost on every redeploy** (Render's disk is
> temporary). For a quick test only, you can set `SERVE_MEDIA=true` instead of the R2 variables.

## 3. Backend — Render

1. <https://dashboard.render.com> → **New → Blueprint** → choose the GitHub repo. Render reads
   [`render.yaml`](render.yaml) and creates the `boutique-api` service.
2. Fill in the requested variables:

   | Variable | Value |
   |---|---|
   | `DATABASE_URL` | Neon connection string |
   | `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS` | your Vercel URL, e.g. `https://boutique.vercel.app` (fill in after step 4, then redeploy) |
   | `DJANGO_SUPERUSER_EMAIL`, `DJANGO_SUPERUSER_PASSWORD` | your staff account: use a strong, unique password |
   | `R2_BUCKET`, `R2_ENDPOINT_URL`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_PUBLIC_DOMAIN` | from step 2 (`R2_PUBLIC_DOMAIN` without `https://`) |
   | `SEED_DEMO` | `true` to load the demo catalog, `false` for an empty real store |

   `DJANGO_SECRET_KEY` is generated automatically.
3. Deploy. [`backend/build.sh`](backend/build.sh) installs the dependencies, collects static files,
   migrates the database, creates the staff account and seeds data.
4. Check `https://boutique-api.onrender.com/api/health/`. It should return `{"status": "ok"}`.

If Render gives the service a different URL (e.g. `boutique-api-x1y2.onrender.com`), use that URL
in step 4.

## 4. Frontend — Vercel

1. <https://vercel.com/new> → import the GitHub repo.
2. **Root Directory: `frontend`**. The framework (Vite), build command and output directory are read
   from [`frontend/vercel.json`](frontend/vercel.json).
3. If your Render URL is not `https://boutique-api.onrender.com`, edit the four `destination` URLs in
   `frontend/vercel.json`, commit and push.
4. Deploy, then put the Vercel URL into `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` on Render
   (step 3) and redeploy the backend.

The shop is at your Vercel URL, the dashboard at `/dashboard`, and the Django admin at `/admin/`.

## After deploying

- Log in at `/connexion` with the staff account, then open **Dashboard → Contenu & réglages** to set
  the store name, phones, WhatsApp number, texts and social links.
- Set real delivery prices in **Dashboard → Livraison**.
- The free Render service sleeps when idle. A free uptime monitor (e.g. UptimeRobot) can ping
  `/api/health/` every 10–14 minutes to keep it awake; one always-on service fits within the
  750 free hours. For a real shop, a small paid instance or VPS removes the cold starts.
- Every push to `main` redeploys both sides automatically. GitHub Actions
  ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs the tests.
