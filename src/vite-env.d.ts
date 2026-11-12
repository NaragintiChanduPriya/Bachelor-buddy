/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL for API calls. Defaults to `/api`, which the dev and preview servers proxy. */
  readonly VITE_API_BASE_URL?: string
  /** "true" shows the TanStack Query Devtools launcher in development. Off by default. */
  readonly VITE_QUERY_DEVTOOLS?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
