# Contributing to FixTree

Thanks for helping. Small, focused pull requests are best.

## Before you start

- Read [PLAN.md](PLAN.md) for the scope of version 1.
- For a bug, open an issue with the steps to reproduce.
- For a new feature, open an issue first. Version 1 is coding and electronics only.

## Set up

```bash
npm install
cp .env.example .env.local   # optional: demo mode works without keys
npm run dev
```

## Checks

Run these before you push. CI runs the same ones.

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Rules for changes

- **Ranking**: `src/lib/ranking.ts` is the only place that scores fixes. Keep the Wilson lower
  bound. Add a test in `tests/ranking.test.ts` for any change.
- **Voting**: one vote per user per fix. The database enforces it, and `applyVote` mirrors it.
- **Permissions**: put rules in `src/lib/permissions.ts` and mirror them in the SQL policies.
- **Moderation**: dangerous or illegal content is blocked in `src/lib/moderation.ts`, used by the
  form and by the server action.
- **Demo data**: edit `src/lib/demo-data.ts`, then run `node scripts/generate-seed.ts` to update
  `supabase/seed.sql`. Keep every demo row marked as demo.
- **Secrets**: never commit `.env.local` or keys. `.env.example` lists the variable names only.

## Style

- TypeScript strict mode. No `any` unless it is documented.
- Tailwind utility classes, mobile first. Keep text short and clear.
- Use semantic HTML and label every form control.
- Keep pages accessible: visible focus, good contrast, working keyboard order.

## Commits

Use a short summary line that says what changed and why, for example:

```
fix: keep failed votes visible in the fix tree
```

## Code of conduct

By taking part you agree to the [Code of Conduct](CODE_OF_CONDUCT.md).
