/** Typed access to the build-time environment. */
export const env = {
  /**
   * Base URL for every API call. The default `/api` is proxied to the backend by the Vite dev
   * and preview servers (see vite.config.ts); a deployment points it at the real API origin.
   */
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? '/api',
} as const
