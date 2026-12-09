# Forkcast: notes for Claude

Forkcast is a phone-first web app that plans meals, builds one shopping list and keeps track of the pantry.
The owner, Aisling, is not a developer: explain changes in plain language, without jargon.

## Read these before changing anything

| Doc | Read it when |
|---|---|
| [docs/brief.md](docs/brief.md) | You need the why: the problem, who it's for, how we'll know it works. |
| [docs/PRD.md](docs/PRD.md) | Building any feature. It has the user flows, edge cases and scope (phase 1 vs later). |
| [docs/PRD.md, "Pantry rules" in 3.4](docs/PRD.md#34-shopping-list) | Touching the shopping list, the pantry or "Keep stocked". These rules decide what goes on the list. Follow them exactly. |
| [docs/design-system.md](docs/design-system.md) | Building or styling any screen. Colours, fonts, spacing, buttons and every component. |
| [docs/landing-page.md](docs/landing-page.md) | Building or changing the landing page. |
| [docs/deployment.md](docs/deployment.md) | Touching anything in `.github/workflows/`, `wrangler.jsonc` or app settings. |

If a request goes against one of these docs, say so before doing it. If a decision changes, update the doc in the same pull request.

## Tech

- TypeScript + React + Vite, run with **Bun**. Node 22.
- Tests: Vitest + Testing Library (`src/**/*.test.tsx`).
- Hosting: Cloudflare Workers serving the built `dist/` folder (`wrangler.jsonc`). Addresses under `/api/` go to a small Worker in `worker/` first.
- Recipes: Spoonacular, called only from `worker/` so the key (`SPOONACULAR_API_KEY`, a Cloudflare secret) never reaches the browser.
- Accounts: Supabase, for Google sign-in and saving the plan (`src/data/account.ts`). Its public URL and publishable key come from GitHub repository variables at build time. Database rules live in `supabase/migrations/`. Signed out, people can see home (tonight and the plan), make a plan and look at My recipes; Add a recipe, Pantry and Account (where Settings live) ask them to sign in.

Commands:

```sh
bun install
bun run dev      # local app
bun run test     # must pass before a PR
bun run build    # must pass before a PR (also type-checks)
bun run lint
```

If you add or upgrade packages, commit the updated `bun.lock`. The Bun version in both workflows must match the one that wrote the lockfile, or CI fails at "bun install --frozen-lockfile".

## Design rules (short version; the full rules are in docs/design-system.md)

- Use the CSS variables in `src/styles/tokens.css`. Never hard-code a colour, font, radius or shadow.
- **Coral leads.** Coral fill (`--coral`) with dark text (`--on-coral`, never white) is the one main action per screen. Every other action is a deep coral outline.
- **Blue** is only for the gingham, the selected tab or section, and small info tags. Never a button fill.
- **Pinky red** (`--warn` on `--warn-bg`) only for important things: reminders to do something, changes (Undo messages) and problems.
- **Yellow** (`--note`) only for sticky notes: how the app works and what's happening.
- Which notice to use (sticky note, red warning, Undo message, "Are you sure?" sheet, pop-up): see "Notices" in docs/design-system.md.
- **No green anywhere.**
- **Kalam** for screen titles (and empty-screen headings), dish names and sticky-note headings only. **DM Sans** for everything else, including all buttons.
- Every button is a pill. Phone first: 390px wide, 20px side gutter, 44px minimum tap targets.
- Plain, friendly words: buttons are verbs, no jargon ("sync", "inventory").

## Rules for pull requests

- Work on a branch and open a pull request. Never push straight to `main`.
- Fill in the PR template (`.github/pull_request_template.md`).
- The check **"Comprobar el PR"** must be green. Never rename it: the rule on `main` looks for that exact name.
- **No secrets in code.** No API keys, tokens or passwords in any file, commit, PR or chat. `.env` files are ignored by git. Secrets live in GitHub or Cloudflare settings.
