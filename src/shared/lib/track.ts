// Usage analytics (self-hosted Umami, proxied by nginx under /stats).
// No website id (local dev, tests): the tracker is never loaded and track() does nothing.
export function startAnalytics(): void {
  const websiteId = import.meta.env.VITE_UMAMI_WEBSITE_ID
  if (!websiteId) return

  const script = document.createElement('script')
  script.src = '/stats/script.js'
  script.dataset.websiteId = websiteId
  // Visits from any other hostname are ignored.
  script.dataset.domains = 'www.climbd.net'
  // The emailed links carry a one-time token in the hash (`#token=…`): it must never be sent.
  script.dataset.excludeHash = 'true'
  document.head.append(script)

  window.addEventListener('appinstalled', () => track('pwa_installed'))
}

// Counts an action that worked. Never pass a user id, a name or an email.
export function track(event: string, data?: Record<string, string | number | undefined>): void {
  // Missing when analytics is off or an ad blocker dropped the script.
  window.umami?.track(event, data)
}
