# FixTree — Plan

FixTree is a public site where people solve problems with fixes that are proven by
real results. Version 1 covers two topics: **Coding** and **Electronics**.

A fix is not just a post. It carries votes from real setups. Fixes are ranked with
the **Wilson lower bound**, so one lucky vote cannot beat fifty votes.

---

## 1. Pages

| Route | Access | What it does |
| --- | --- | --- |
| `/` | Public | Hero, search, topic cards, top fixes, safety note |
| `/problems` | Public | Browse and search problems. Filters: topic, status, sort. Shows similar problems |
| `/problems/new` | Login | Post a problem: title, details, topic, setup tags (OS, board, version). Shows similar problems while you type |
| `/problems/[id]` | Public | Problem details, ranked fixes, failed attempts, follow-up tree, vote form, add-fix form, report |
| `/login` | Public | GitHub and Google login |
| `/auth/callback` | Public | Supabase OAuth code exchange |
| `/auth/signout` | Login | Ends the session |
| `/admin` | Admin | Reports queue + hidden content moderation |
| `/guidelines` | Public | Safety rules, blocked content, rate limits, disclaimer |
| `/sitemap.xml`, `/robots.txt` | Public | SEO |

Browsing needs no login. Posting, voting, and reporting need a login.

---

## 2. Database design

Postgres on Supabase. Migrations live in `supabase/migrations/`, demo data in
`supabase/seed.sql` (15 problems, labelled `is_demo = true`).

```
profiles
  id uuid pk (auth user id; demo rows use fixed uuids)
  handle text unique, display_name text, avatar_url text
  role text check in ('user','admin'), created_at

problems
  id uuid pk, author_id uuid -> profiles
  title text, details text, topic topic_enum ('coding','electronics')
  os text, board text, version text
  tags text[]
  status text check in ('open','solved','hidden')
  is_demo bool, created_at, updated_at
  search_vector tsvector (generated from title + details)

fixes
  id uuid pk, problem_id uuid -> problems, author_id uuid -> profiles
  parent_fix_id uuid -> fixes (null = top-level fix, set = "this failed, try this next")
  title text, steps text[] (ordered)
  is_demo bool, created_at

fix_votes
  fix_id uuid -> fixes, user_id uuid -> profiles
  worked bool, setup_os text, setup_board text, setup_version text, note text
  created_at
  primary key (fix_id, user_id)      -- one vote per user per fix

reports
  id uuid pk, reporter_id uuid, problem_id uuid null, fix_id uuid null
  reason text, details text, status text check in ('open','resolved','dismissed')
  created_at
  exactly one target (problem or fix) by check constraint

rate_limits
  key text, window_start timestamptz, count int
  primary key (key, window_start)    -- written only by a security definer function
```

### Row level security

| Table | Read | Write |
| --- | --- | --- |
| `profiles` | everyone | own row only; `role` cannot change (trigger blocks it) |
| `problems` | everyone except `status = 'hidden'` | insert as self; update/delete own or admin |
| `fixes` | everyone (hidden problems are filtered by join/status) | insert as self; update/delete own or admin |
| `fix_votes` | everyone (needed to rank) | insert/update/delete own only, `auth.uid()` enforced |
| `reports` | admins only | insert as self; update (status) admins only |
| `rate_limits` | no direct access | `check_rate_limit()` security definer only |

Helpers: `is_admin()` and `check_rate_limit(key, limit, window)` are
`security definer` with `search_path = public`.

### Ranking

`score = wilson_lower_bound(worked, total, z = 1.96)`.

Viewer setup: when the viewer gives OS / board / version, votes whose stored setup
matches every given field form the **setup scope**. If that scope has at least 3
votes, the fix is scored on it; otherwise it is scored on all votes and the UI says
"all setups". Failed attempts are always shown, with the number of failures and
the notes, so nobody repeats them.

---

## 3. Phases

| Phase | Work | Check |
| --- | --- | --- |
| 0 | Scaffold, plan, docs, CI, env example | `npm run build` |
| 1 | Design system, layout, home, guidelines | build + preview |
| 2 | Types, demo data, data layer (Supabase or demo fallback) | build |
| 3 | Ranking, voting, permissions, moderation, rate limit + tests | `npm test` |
| 4 | Problem list, search, problem page, fix tree, vote UI | build |
| 5 | Post problem, add fix, report, admin moderation | build |
| 6 | Auth (GitHub, Google), callback, proxy session refresh, SQL + seed | build, SQL review |
| 7 | SEO, a11y pass, README, final tests, commit and push | CI green |

Each phase is committed on its own.

---

## 4. Free-tier choices

- **Supabase** (free): Postgres, Auth with GitHub and Google providers, RLS.
- **Vercel** (free): Next.js hosting.
- No paid API. Search uses Postgres full-text + `pg_trgm` for fuzzy titles.
- Rate limits and spam filter run in the app and in Postgres, not a paid service.

## 5. Out of scope for v1

Email notifications, image uploads, reputation beyond vote counts, mobile app.
