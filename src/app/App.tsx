import { captureException } from '@sentry/react'
import { RouterProvider } from 'react-router-dom'
import { ErrorBoundary } from './ErrorBoundary'
import { Providers } from './providers'
import { router } from './router'

export function App() {
  return (
    <ErrorBoundary>
      <Providers>
        {/* Errors inside routes end in RouteError and never reach ErrorBoundary. */}
        <RouterProvider router={router} onError={(error) => captureException(error)} />
      </Providers>
    </ErrorBoundary>
  )
}
