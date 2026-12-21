# Move Tesli to your own Supabase — step by step

> **Done on 2026-12-19:** steps 1–5 were completed for project **tesli** (`plcxdfkpgeftnvmeadam`).
> Only step 6 (Google) and step 7 (main admin) remain. Keep this file for setting up another project later.

You do steps 1–4 in your browser (about 15 minutes). Then send Claude the two values from step 5,
and Claude connects the website and admin panel to your project.

## 1. Create the project
1. Go to https://supabase.com/dashboard and sign in with **your** account.
2. **New project** → name `tesli`, choose a database password (save it in your password manager),
   region **Frankfurt (eu-central-1)** or **Ireland (eu-west-1)** — closest to Tbilisi.
3. Wait until the project says it is ready (1–2 minutes).

## 2. Create the database (one paste)
1. Left menu → **SQL Editor** → **New query**.
2. Open the file `tesli-site/supabase/setup.sql`, select all, copy, paste into the editor.
3. Click **Run**. You should see "Success. No rows returned".
   If you see a red error, nothing was saved — copy the error message to Claude.
4. Check: left menu → **Table Editor**: `products` has 13 rows, `settings` has 6 rows.

## 3. Add the admin function (creates/deletes admin logins)
1. Left menu → **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Function name: `admin-users` (exactly this).
3. Delete the example code, then paste everything from `tesli-site/supabase/functions/admin-users/index.ts`.
4. Click **Deploy function**.
5. Open the function → **Details** (or Settings) → turn **OFF** "Enforce JWT verification" (or "Verify JWT") → Save.
   The function checks who is calling by itself; with this ON, the first-admin setup screen cannot work.

## 4. Sign-in settings
1. **Authentication → Sign In / Providers**: keep **Email** enabled and keep **"Allow new users to sign up" ON**
   (Google sign-up needs it). Admin logins are only made through the admin panel, so this is safe.
2. **Authentication → URL Configuration**:
   - Site URL: `http://localhost:8080` for now (later your real domain).
   - Redirect URLs → Add: `http://localhost:8080/**` (later also `https://your-domain/**`).

## 5. Send Claude these two values
**Project Settings → API** (or **Connect**):
- **Project URL** — looks like `https://abcdefghijklmnop.supabase.co`
- **Publishable key** — starts with `sb_publishable_…` (older projects: the `anon` `public` key)

Both are public and safe to share. **Never send** the `service_role` / `sb_secret_…` key or your database password.

## 6. Turn on Google sign-in (after Claude has switched the site over)
1. https://console.cloud.google.com → create project **Tesli**.
2. **Google Auth Platform → Branding / OAuth consent screen**: app name *Tesli*, your support email, Audience **External**.
3. **Clients → Create client → Web application**, name *Tesli website*:
   - Authorized JavaScript origins: `http://localhost:8080`
   - Authorized redirect URIs: `https://<your-project-ref>.supabase.co/auth/v1/callback`
     (Supabase shows this exact address on the Google provider page — copy it from there.)
4. Copy the **Client ID** and **Client secret**.
5. Supabase → **Authentication → Sign In / Providers → Google** → Enable → paste both → Save.
6. Open http://localhost:8080 → person icon → **Continue with Google**.

## 7. Create your main admin
Open http://localhost:8080/admin/ — the first-time screen asks for your name, email and password.
That account becomes the **main admin**. (Only works while there are no admins yet.)

## The old project
`cavtpmhwjtfemllegdum` is left exactly as it is. It is not used once the site points to your project.
