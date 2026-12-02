# Deployment

How pull requests get checked and how the app gets published. This is the setup from class, switched on now that Forkcast has app code.

## The pieces

| File | What it does |
|---|---|
| `.github/pull_request_template.md` | Pre-fills every new pull request with the same questions: what changes, why, how it was tested, what happens if it fails, how to turn it off. |
| `.github/workflows/comprobar-pr.yml` | **Quality check (CI).** On every pull request, and every push to a branch that isn't `main`, it installs the app, runs the tests and checks that the app builds. Its check is called **"Comprobar el PR"**. Needs no secrets. |
| `.github/workflows/desplegar.yml` | **Automatic publishing (CD) to Cloudflare Workers.** A pull request gets its own preview link (posted as a comment on the PR). A push to a `staging` branch updates a fixed staging site. A merge into `main` publishes to production. After publishing, it checks that the site actually responds. Needs the two Cloudflare secrets below. |
| `wrangler.jsonc` | Tells Cloudflare the Worker's name (`forkcast`), that the site is the files in `dist/`, and that addresses starting with `/api/` go to our small server first. The web address will be `forkcast.<your-subdomain>.workers.dev`. |
| `worker/` | **Our small server.** It answers `/api/recipes` by asking Spoonacular, so the Spoonacular key stays on Cloudflare and never reaches the browser. Answers are kept for an hour so repeat look-ups don't use up the free daily allowance. Everything else is the app's own files, served as before. |

The check name **"Comprobar el PR"** must stay exactly as it is, because the rule on `main` (see below) looks for that exact name.

## How it's wired up

- **Package manager:** Bun (version pinned in both workflows; keep it in step with the `bun.lock` file). Node 22.
- **Commands:** `bun run test` runs the tests, `bun run build` builds the site into `dist/`.
- **Hosting:** Cloudflare Workers serving the built files ("static assets"). Any address without a file gets the app itself, so links like `/plan` will work once there are screens. Addresses starting with `/api/` run `worker/index.ts` instead.
- **On a computer:** `bun run dev` answers `/api/...` the same way. To see real recipes locally, put `SPOONACULAR_API_KEY=...` in a file called `.env.local` (git ignores it). Without it, the Recipes tab says recipes are nearly here.
- **Wrangler version:** pinned in `desplegar.yml` (`wrangler@4.151.3`).
- **First publish:** Cloudflare can't make a preview for a Worker that doesn't exist yet. Until the first merge into `main` creates it, the publishing check passes with a warning and no preview link.

## App settings (environment variables)

| Name | Kind | Where it lives | What it's for |
|---|---|---|---|
| `SPOONACULAR_API_KEY` | **Secret** | Cloudflare: Workers & Pages → forkcast → Settings → Variables and Secrets | Recipe search. Used only by the server in `worker/`. |

Cloudflare keeps secrets between publishes, and previews use the same ones. If the key is missing, the app still works and the Recipes tab shows a "Recipes are nearly here" note.

When Supabase arrives:
- Its **public** values (project URL and publishable key) are safe in the browser. They'll be passed to the build step in `desplegar.yml` from GitHub repository variables, not written into a file.
- Anything **secret** goes in GitHub secrets or Cloudflare secrets, never in a file in the repo. `.env` files are ignored by git on purpose.

## Things you need to do yourself on GitHub and Cloudflare

These can't be done from code.

1. **Make the repository Public** (if your class asks for it, and if you're happy for the code to be visible). Settings → General → scroll to "Danger Zone" → Change visibility. Rulesets on a free GitHub account only work on public repos.
2. **Add the two Cloudflare secrets.** Settings → Secrets and variables → Actions → New repository secret:
   - `CLOUDFLARE_ACCOUNT_ID`: your Cloudflare account ID (in the Cloudflare dashboard, on the Workers & Pages overview).
   - `CLOUDFLARE_API_TOKEN`: create one in Cloudflare under My Profile → API Tokens, using the "Edit Cloudflare Workers" template.
   Never paste these values into a file, a chat or a pull request. Until they exist, the "Publicar en Cloudflare Workers" check fails with a message saying the secrets are missing. That's expected and doesn't block anything.
3. **Add the Spoonacular key** (for recipe search):
   - Make a free account at spoonacular.com/food-api, then open your Profile / Console and copy the API key.
   - In Cloudflare: Workers & Pages → **forkcast** → Settings → **Variables and Secrets** → Add. Type: **Secret**. Name: `SPOONACULAR_API_KEY`. Value: paste the key. Save (choose "Deploy" if it asks).
   - Never paste the key into a file, a chat or a pull request.
4. **Create the ruleset on `main`.** Settings → Rules → Rulesets → New branch ruleset:
   - Target: the default branch (`main`), enforcement **Active**.
   - Turn on **Require a pull request before merging**, and under allowed merge methods keep only **Merge commit**.
   - Turn on **Require status checks to pass** and add **Comprobar el PR**. (GitHub can only suggest this name after the check has run at least once.)
   - Optionally turn on **Block force pushes**.
