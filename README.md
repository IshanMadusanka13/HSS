# Holy Shit Squad

A mobile-first story book reading & curated photo/video gallery web application built with **Next.js (App Router)**, **Tailwind CSS**, **Supabase (PostgreSQL + Storage)**, and **Google Photos Shared Albums**.

## Setup

### 1. Supabase Database & Storage
1. Open your Supabase project dashboard → **SQL Editor** → **New query**.
2. Run `supabase/schema.sql` (initial tables, RLS policies, and `story-images` bucket).
3. Run `supabase/ChangeSet02.sql` (sets up `gallery_albums` for Google Photos shared album links — no Google Cloud OAuth required).

### 2. Local Development
1. Configure `.env.local` using `.env.example` as a reference:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY`
   - `CRON_SECRET`
2. Install dependencies and start the dev server:
   ```bash
   npm install
   npm run dev
   ```

### 3. Deploying to Vercel
1. Push the repository to GitHub and import it in Vercel.
2. Add the four environment variables from `.env.example` in **Vercel Project Settings → Environment Variables**.
3. `vercel.json` automatically configures a twice-weekly keep-alive ping to `/api/keep-alive` every **Wednesday and Saturday at 06:00 UTC** (`11:30 AM` UTC+5:30) so the free Supabase project stays active.
