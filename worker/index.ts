// The Cloudflare Worker: the front door for Forkcast on the web.
// Addresses starting with /api/ come here (see "run_worker_first" in wrangler.jsonc);
// everything else is the app itself, served straight from the built files in dist/.
import { handleApi, type Env } from './api.ts'

type Assets = { fetch(request: Request): Promise<Response> }

export default {
  async fetch(request: Request, env: Env & { ASSETS: Assets }): Promise<Response> {
    return (await handleApi(request, env)) ?? env.ASSETS.fetch(request)
  },
}
