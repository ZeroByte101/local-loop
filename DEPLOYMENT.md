# Deployment Guide — Local Loop

Follow these steps to deploy your app to Vercel (or similar hosting).

## Prerequisites
- GitHub account (free)
- Vercel account (free, sign up with GitHub)
- Supabase project created with schema applied ✅

## Step 1: Initialize Git & push to GitHub

```powershell
cd "C:\Users\ASUS\Music\Local loop"

# Initialize git
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit: Local Loop hyperlocal discovery engine"

# Create a new repo on GitHub (https://github.com/new)
# Then push (replace YOUR_USERNAME and YOUR_REPO):
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git branch -M main
git push -u origin main
```

## Step 2: Connect to Vercel & Deploy

1. Go to https://vercel.com/new
2. Click **Import Git Repository**
3. Paste your GitHub repo URL and click **Import**
4. Vercel will auto-detect Next.js settings
5. Click **Environment Variables** and add:

   | Name | Value | Type |
   |------|-------|------|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://eeimkkxnctijsbnlhpka.supabase.co` | Public |
   | `SUPABASE_SERVICE_ROLE_KEY` | `<SERVICE_ROLE_KEY>` | Secret |
   | `ADMIN_DASHBOARD_KEY` | (choose a strong secret) | Secret |
   | `UPSTASH_REDIS_REST_URL` | (optional) | Secret |
   | `UPSTASH_REDIS_REST_TOKEN` | (optional) | Secret |

6. Click **Deploy**

That's it! Vercel will build and deploy automatically. Your site will be live at `https://YOUR_PROJECT.vercel.app`.

## Step 3: Verify Deployment

- Visit https://YOUR_PROJECT.vercel.app
- Test: Add a listing, save, recommend, subscribe
- Visit https://YOUR_PROJECT.vercel.app/admin to verify admin UI loads

## Optional: Custom Domain

In Vercel project → Settings → Domains → Add your custom domain.

## Troubleshooting

- **Build fails?** Check Vercel logs (Deployments tab). Usually env var issues.
- **Writes still 503?** Verify `SUPABASE_SERVICE_ROLE_KEY` is set as **Secret** (not Public).
- **Admin panel 401?** Set `ADMIN_DASHBOARD_KEY` to a value you remember, or regenerate in Vercel.

## Local Development (Anytime)

```powershell
$env:NEXT_PUBLIC_SUPABASE_URL = 'https://eeimkkxnctijsbnlhpka.supabase.co'
$env:SUPABASE_SERVICE_ROLE_KEY = '<SERVICE_ROLE_KEY>'
npm run dev
```

Then visit http://localhost:3000.

## Features Summary

✅ Listings (create, view, upvote)
✅ Bookmarks (save/unsave)
✅ Recommendations (like/unlike)
✅ Newsletter subscription
✅ Rate-limiting (prevents abuse)
✅ Spam auto-flagging (heuristics)
✅ Admin moderation UI (`/admin`)
✅ Distributed rate-limiting (optional, with Upstash)
✅ Anonymous user fingerprinting
✅ Supabase persistence (with local fallback)

All tests passing. Ready for production. 🚀
