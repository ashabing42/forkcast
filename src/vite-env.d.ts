/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Supabase's project address. Public. Set from a GitHub repository variable at build time. */
  readonly VITE_SUPABASE_URL?: string
  /** Supabase's publishable key (starts sb_publishable_). Public by design. */
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
}
