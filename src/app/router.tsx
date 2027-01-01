import { wrapCreateBrowserRouter } from '@sentry/react'
import type { ComponentType } from 'react'
import { createBrowserRouter, Outlet, ScrollRestoration } from 'react-router-dom'
import { RouteError } from './ErrorBoundary'
import { UserDtoRoleEnum } from '@api'
import { RequireAuth } from './guards/RequireAuth'
import { RequireRole } from './guards/RequireRole'
import { AppLayout } from './layouts/AppLayout'
import { AuthLayout } from './layouts/AuthLayout'
import { Spinner } from '@/shared/ui/Spinner'

// Every page is code-split: its module is downloaded the first time the route is visited.
const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({
  Component: (await load()).default,
})

// Wrapped so transactions are named by route (`/gyms/:gymId`), not by URL.
export const router = wrapCreateBrowserRouter(createBrowserRouter)([
  {
    // Back/forward navigation returns to the scroll position the page had.
    element: (
      <>
        <ScrollRestoration />
        <Outlet />
      </>
    ),
    errorElement: <RouteError />,
    hydrateFallbackElement: (
      <div className="grid min-h-dvh place-items-center">
        <Spinner />
      </div>
    ),
    children: [
      { path: '/', lazy: page(() => import('@/routes/home')) },
      { path: '/terms', lazy: page(() => import('@/routes/terms')) },
      {
        element: <AuthLayout />,
        children: [
          { path: '/login', lazy: page(() => import('@/routes/login')) },
          { path: '/register', lazy: page(() => import('@/routes/register')) },
          { path: '/forgot-password', lazy: page(() => import('@/routes/forgot-password')) },
          // The paths of the emailed links, set by the backend (`#token=…`).
          { path: '/reset-password', lazy: page(() => import('@/routes/reset-password')) },
          { path: '/activate', lazy: page(() => import('@/routes/activate')) },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { path: '/gyms', lazy: page(() => import('@/routes/gyms')) },
              { path: '/gyms/:gymId', lazy: page(() => import('@/routes/gym-walls')) },
              {
                path: '/gyms/:gymId/competitions/:competitionId',
                lazy: page(() => import('@/routes/competition')),
              },
              {
                path: '/gyms/:gymId/competitions/:competitionId/ranking',
                lazy: page(() => import('@/routes/competition-ranking')),
              },
              {
                path: '/gyms/:gymId/walls/:wallId',
                lazy: page(() => import('@/routes/wall-boulders')),
              },
              {
                path: '/gyms/:gymId/walls/:wallId/holds',
                lazy: page(() => import('@/routes/wall-holds')),
              },
              { path: '/logbook', lazy: page(() => import('@/routes/logbook')) },
              { path: '/me', lazy: page(() => import('@/routes/profile')) },
              {
                element: <RequireRole role={UserDtoRoleEnum.Admin} />,
                children: [
                  { path: '/users/activate', lazy: page(() => import('@/routes/users-activate')) },
                ],
              },
            ],
          },
        ],
      },
      { path: '*', lazy: page(() => import('@/routes/not-found')) },
    ],
  },
])
