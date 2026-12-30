/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_UMAMI_WEBSITE_ID?: string
  readonly VITE_SENTRY_DSN?: string
}

interface Window {
  umami?: { track: (event: string, data?: Record<string, string | number | undefined>) => unknown }
}
