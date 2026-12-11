# FixTree

FixTree is an open-source site where people solve problems with fixes that are proven by real
results. Version 1 covers **Coding** and **Electronics**.

- Search problems, with similar problems shown before someone posts a duplicate.
- Post a problem with a title, details, topic and setup tags (OS, board, version).
- Add fixes as numbered steps. Add a follow-up branch when a fix failed: "this failed, try this
  next".
- Mark a fix **Worked** or **Failed** with your setup and a short note. One vote per user per fix.
- Ranking uses the **Wilson lower bound**, so one lucky vote cannot beat fifty.
- Failed votes and their notes stay visible, so people do not repeat dead ends.
- GitHub and Google login. Browsing needs no login.
- Reports, admin moderation, rate limits, a block list for dangerous or illegal content, and a
  clear notice that this is not medical, legal or emergency help.

Stack: Next.js (App Router), TypeScript, Tailwind CSS, Supabase (Postgres, Auth, RLS). Free tiers
only. No paid APIs.

Read [PLAN.md](PLAN.md) for the pages, the database design and the phases.

---

## Run it locally

Needs Node.js 20.11 or newer (Node 24 is what CI uses).

```bash
git clone https://github.com/sa9841280-hub/fixtree.git
cd fixtree
npm install
cp .env.example .env.local     # then fill it in, or leave it for demo mode
npm run dev
```

Open http://localhost:3000.

**No keys?** The site runs in **demo mode**: 15 sample problems (clearly labelled "Demo data"),
read only, no login. Everything else is visible, including the ranking, the fix tree and the failed
attempts.

```bash
npm test          # ranking, voting, permissions, moderation, rate limits
npm run lint
npm run typecheck
npm run build
```

---

## Set up Supabase (free)

1. Create a project at [supabase.com](https://supabase.com) (free tier).
2. In **Project Settings → API**, copy the **Project URL** and the **anon public key** into
   `.env.local`:

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

3. Open the **SQL Editor** and run the file `supabase/migrations/0001_init.sql`.
   **You should see:** `Success. No rows returned`. In **Table Editor** you now see `profiles`,
   `problems`, `fixes`, `fix_votes`, `reports`, `rate_limits`.

4. Run `supabase/seed.sql` in the same editor (or `supabase db reset` locally).
   **You should see:** 15 demo problems and 436 votes. They are marked `is_demo = true`.

5. Turn on login: **Authentication → Providers** → enable **GitHub** and **Google** with their
   OAuth apps.
   - GitHub callback URL: `https://<project-ref>.supabase.co/auth/v1/callback`
   - Google redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`
   - Add `http://localhost:3000/auth/callback` to **Authentication → URL Configuration → Redirect
     URLs** (add your Vercel URL too).

6. Sign in once on the site. A `profiles` row is created for you by a trigger.
   **You should see:** your name in the header, and a Sign out button.

7. Make yourself an admin in the SQL editor:

   ```sql
   update public.profiles set role = 'admin' where handle = 'your-github-handle';
   ```

   **You should see:** an **Admin** link in the header, and the moderation queue at `/admin`.

### Database safety

- Row level security is on for every table. See `supabase/migrations/0001_init.sql`.
- One vote per user per fix comes from the primary key `fix_votes (fix_id, user_id)`.
- Role changes are guarded by a trigger; a user cannot make themselves an admin.
- Rate limits run in a `security definer` function, `check_rate_limit`.
- The anon key is safe in the browser. The service role key is not; it is optional and server only.

---

## Deploy on Vercel (free)

1. Push the repo to GitHub (already done for this project).
2. In [vercel.com](https://vercel.com), **Add New → Project**, import the repo.
3. Add the environment variables from `.env.local` in **Settings → Environment Variables**.
   Set `NEXT_PUBLIC_SITE_URL` to your production URL, for example
   `https://fixtree.vercel.app`.
4. Deploy. **You should see:** the build log ends with "Deployment completed", and the home page
   opens with your 15 demo problems.
5. Back in Supabase → **Authentication → URL Configuration**, add
   `https://your-app.vercel.app/auth/callback` to the redirect URLs. Save.
6. Open the site, sign in, and post a test problem.
   **You should see:** the new problem at the top of `/problems`, and a vote counts on the fix you
   add.

---

## Project layout

```
src/app                 pages (App Router), API route, sitemap, robots
src/components          UI: header, cards, fix tree, forms
src/lib                 ranking, permissions, moderation, validation, data layer
src/lib/supabase        server and browser clients
supabase/migrations     schema, policies, functions
supabase/seed.sql       15 demo problems (generated)
scripts/generate-seed.ts regenerates seed.sql from src/lib/demo-data.ts
tests                   ranking, voting, permissions, moderation, rate limits
```

## Safety

FixTree is **not** medical, legal or emergency help. The posting form and the server check text
for dangerous or illegal content and reject it. Medical, legal and emergency text gets a warning
with advice to contact a professional. See `/guidelines`.

## License

MIT. See [LICENSE](LICENSE).
