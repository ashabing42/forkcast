# Deployment

This is the deployment setup from class, saved here so it's ready when Forkcast has real app code.
Nothing here runs yet. The two workflow files live in `docs/deployment/`, and GitHub only runs workflows that sit in `.github/workflows/`, so they are switched off on purpose until there is an app to test and publish.

## The three pieces

| File | What it does | Live now? |
|---|---|---|
| `.github/pull_request_template.md` | Pre-fills every new pull request with the same questions: what changes, why, how it was tested, what happens if it fails, how to turn it off. | Yes |
| `docs/deployment/comprobar-pr.yml` | **Quality check (CI).** On every pull request, and every push to a branch that isn't `main`, it installs the app, runs the tests and checks that the app builds. Its check is called **"Comprobar el PR"**. Needs no secrets. | No, reference copy |
| `docs/deployment/desplegar.yml` | **Automatic publishing (CD) to Cloudflare Workers.** A pull request gets its own preview link (posted as a comment on the PR). A push to a `staging` branch updates a fixed staging site. A merge into `main` publishes to production. After publishing, it checks that the site actually responds. | No, reference copy |

The check name **"Comprobar el PR"** must stay exactly as it is, because the rule on `main` (see below) looks for that exact name.

## What to change once the app's tech stack is chosen

These files come from the old Lovable version, so a few lines assume Lovable's setup. When we pick the stack for the new app:

1. **Package manager and versions.** Both files use Bun (`bun install --frozen-lockfile`, `bun run test`, `bun run build`) and Node 22. If the new app uses npm or pnpm instead, swap those commands and the "setup Bun" step.
2. **Test and build commands.** The app needs a `test` script and a `build` script in `package.json`. If they're named differently, update steps 4 and 5 in both files.
3. **Cloudflare config (wrangler).** Publishing uses `wrangler` (the Cloudflare command-line tool). Lovable generated its config automatically during the build. The new app will need its own `wrangler.jsonc` (or `wrangler.toml`) that says the Worker's name and where the build output is. The Worker name decides the web address: `<worker-name>.<your-subdomain>.workers.dev`.
4. **Workers vs Pages.** The PRD currently says "likely Cloudflare Pages". The class setup uses Cloudflare **Workers**, which is what Cloudflare now recommends for new sites, so it's worth updating the PRD to match.
5. **App settings (environment variables).** Step 7 of `desplegar.yml` reads `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` from a Lovable `.env` file. If Forkcast uses Supabase or other services, decide how those values get to Cloudflare (for public values, a `vars` section in the wrangler config; for anything secret, Cloudflare secrets, never a file in the repo).
6. **Then switch them on.** Move both files into `.github/workflows/`, open a pull request, and watch the checks run.

## Things you need to do yourself on GitHub and Cloudflare

These can't be done from code. Do them when you're ready to switch the workflows on (the secrets) or anytime (the rest).

1. **Make the repository Public** (if your class asks for it, and if you're happy for the code to be visible). Settings → General → scroll to "Danger Zone" → Change visibility. Rulesets on a free GitHub account only work on public repos.
2. **Add the two Cloudflare secrets.** Settings → Secrets and variables → Actions → New repository secret:
   - `CLOUDFLARE_ACCOUNT_ID`: your Cloudflare account ID (in the Cloudflare dashboard, on the Workers & Pages overview).
   - `CLOUDFLARE_API_TOKEN`: create one in Cloudflare under My Profile → API Tokens, using the "Edit Cloudflare Workers" template.
   Never paste these values into a file, a chat or a pull request.
3. **Create the ruleset on `main`.** Settings → Rules → Rulesets → New branch ruleset:
   - Target: the default branch (`main`), enforcement **Active**.
   - Turn on **Require a pull request before merging**, and under allowed merge methods keep only **Merge commit**.
   - Turn on **Require status checks to pass** and add **Comprobar el PR**. (GitHub can only suggest this name after the check has run at least once, so add it after the first pull request with the live workflow.)
   - Optionally turn on **Block force pushes**.
