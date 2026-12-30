// Error tracking (self-hosted GlitchTip). Imported first in main.tsx: it must run before the router is created.
import * as Sentry from '@sentry/react'
import { reactRouterBrowserTracingIntegration } from '@sentry/react/react-router'

const dsn = import.meta.env.VITE_SENTRY_DSN

// No DSN (tests, builds without it): nothing is reported.
if (dsn) {
  Sentry.init({
    dsn,
    // Same origin, so the CSP allows it. nginx (Vite in dev) passes the events on to GlitchTip.
    tunnel: '/monitoring',
    environment: import.meta.env.MODE,
    tracesSampleRate: 0.01,
    // GlitchTip supports neither streamed spans nor sessions, both on by default.
    traceLifecycle: 'static',
    // Or almost every visit would send a report about its unsampled transaction.
    sendClientReports: false,
    integrations: (defaults) => [
      ...defaults.filter(({ name }) => name !== 'BrowserSession'),
      reactRouterBrowserTracingIntegration(),
    ],
    // Never the user's IP.
    dataCollection: { userInfo: false },
  })
}
