# CivicClean

Community-powered civic sanitation reporting, tracking, and municipal resolution app built with Next.js 15, Tailwind CSS, Leaflet, and Supabase.

## Local Setup

1. Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in its **SQL Editor**.
2. Copy `.env.example` to `.env.local` and fill both values (never commit `.env.local`):
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. Install dependencies and start the dev server:
   ```bash
   npm install
   npm run dev
   ```
4. Open `http://localhost:3000`.

## Deploying via GitHub

> **Important:** Because CivicClean uses Next.js API Route Handlers (`/api/*`), HTTP-only session cookies, and a private `SUPABASE_SERVICE_ROLE_KEY`, it requires a Node/serverless host (not static-only GitHub Pages).

### 1. Push your repository to GitHub
`.gitignore` excludes `node_modules`, `.next`, and `.env*.local` so your secret keys stay local.

```bash
git init
git add .
git commit -m "Initial CivicClean commit"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

Every push runs `.github/workflows/ci.yml` (`npm ci`, `npm run typecheck`, `npm run build`).

### 2. Connect GitHub to a Next.js Host (Recommended: Vercel)
1. Go to [vercel.com](https://vercel.com), click **Add New → Project**, and import your GitHub repository.
2. Under **Environment Variables**, add:
   - `SUPABASE_URL` = your Supabase Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` = your Supabase secret/service role key
3. Click **Deploy**. Any future `git push` to `main` automatically rebuilds and deploys your live website.

*(Alternative hosts with native GitHub auto-deploy for Next.js: Netlify, Render, or Railway — set the same two environment variables and build command `npm run build` / start command `npm run start`.)*

## Pages & API

- **Pages:** `/`, `/overview`, `/report`, `/community`, `/login`, `/admin`
- **API:** `/api/complaints`, `/api/complaints/:id`, `/api/complaints/:id/verify`, `/api/complaints/:id/comments`, `/api/stats`, `/api/activity`, `/api/auth/*`, `/api/admin/users/*`
