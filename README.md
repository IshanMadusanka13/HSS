# Holy Shit Squad

A mobile-first story book reading web application built with **Next.js (App Router)**, **Tailwind CSS**, and **Supabase (PostgreSQL + Storage)**.

## Setup

### 1. Supabase Database & Storage
1. Open your Supabase project dashboard.
2. Go to **SQL Editor** → **New query**.
3. Copy the entire contents of `supabase/schema.sql` and click **Run**.
   This creates the `books`, `chapters`, `feedbacks`, and `keep_alive` tables, configures Row Level Security (RLS), and sets up the `story-images` storage bucket.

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
2. Add the same four environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `CRON_SECRET`) in **Vercel Project Settings → Environment Variables**.
3. `vercel.json` automatically configures a twice-weekly keep-alive ping to `/api/keep-alive` every **Wednesday and Saturday at 06:00 UTC** (`11:30 AM` UTC+5:30) so the free Supabase project stays active.
