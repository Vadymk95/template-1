import { lazy, type ReactElement } from 'react';
import { createBrowserRouter, Navigate, Outlet, type RouteObject } from 'react-router';

import { App } from '@/app/App';
import { RoutesPath } from '@/shared/paths';
import { isSignedIn, useSession } from '@/shared/session';
import { RouteErrorBoundary } from '@/shared/ui/RouteErrorBoundary';

// Every page is its own chunk; the one Suspense in `App.tsx` covers them all.
const HomePage = lazy(() => import('@/pages/HomePage'));
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

// Routes under it need a signed-in user; anyone else goes to the login page.
const RequireSignIn = (): ReactElement =>
    useSession(isSignedIn) ? <Outlet /> : <Navigate to={RoutesPath.Login} replace />;

export const routes: RouteObject[] = [
    {
        path: RoutesPath.Root,
        element: <App />,
        errorElement: <RouteErrorBoundary />,
        children: [
            {
                // An error in a page renders here, inside the shell: the header and footer stay.
                errorElement: <RouteErrorBoundary />,
                children: [
                    { index: true, element: <HomePage /> },
                    { path: RoutesPath.Login, element: <LoginPage /> },
                    {
                        element: <RequireSignIn />,
                        children: [{ path: RoutesPath.Profile, element: <ProfilePage /> }]
                    },
                    { path: RoutesPath.NotFound, element: <NotFoundPage /> }
                ]
            }
        ]
    }
];

export const router = createBrowserRouter(routes);
