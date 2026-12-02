# Forkcast

Forkcast is a mobile-first web app that takes the thinking out of home cooking.
It plans your meals, builds one shopping list that matches them, keeps track of what's already in your cupboard, and reminds you about prep.

## Docs

- [Product brief](docs/brief.md): the problem, who it's for, and how we'll know it works
- [Product requirements (PRD)](docs/PRD.md): features, user flows, edge cases and scope
- [Design system](docs/design-system.md): colours, fonts, buttons and components
- [Landing page guidelines](docs/landing-page.md): structure and messaging rules for the landing page
- [Deployment](docs/deployment.md): how pull requests get checked and the app gets published

## Platform

Web app (phone-first) built with TypeScript, React and Vite, hosted on Cloudflare Workers. Recipes come from Spoonacular, through a small server in `worker/` that keeps the key secret. Accounts and saved plans use Supabase, with Google sign-in.

## Running it on a computer

You need [Bun](https://bun.sh) installed.

```sh
bun install      # get the building blocks
bun run dev      # open the app locally (the address appears in the terminal)
bun run test     # run the tests
bun run build    # build the site into dist/
```
