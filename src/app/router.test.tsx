import { screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RoutesPath } from '@/shared/paths';
import { signOut, useSession } from '@/shared/session';
import { renderWithProviders } from '@/test/test-utils';

import { routes } from './router';

vi.mock('@/pages/HomePage', () => ({
    default: () => {
        throw new Error('page exploded');
    }
}));

const open = (path: string) => {
    const router = createMemoryRouter(routes, { initialEntries: [path] });
    renderWithProviders(<RouterProvider router={router} />);
    return router;
};

describe('the sign-in guard', () => {
    // jsdom does not implement scrolling, which route changes trigger.
    beforeEach(() => {
        vi.stubGlobal('scrollTo', vi.fn());
    });
    afterEach(() => {
        signOut();
        vi.unstubAllGlobals();
    });

    it('sends a signed-out visitor from a protected page to the login page', async () => {
        const router = open(RoutesPath.Profile);

        await waitFor(() => {
            expect(router.state.location.pathname).toBe(RoutesPath.Login);
        });
    });

    it('lets a signed-in user reach the protected page', async () => {
        useSession.getState().signIn('Test User', 'token-123');
        const router = open(RoutesPath.Profile);

        expect(await screen.findByRole('heading', { name: /your profile/i })).toBeInTheDocument();
        expect(router.state.location.pathname).toBe(RoutesPath.Profile);
    });
});

describe('a page that throws', () => {
    beforeEach(() => {
        // React and the logger both print the error: keep the test output clean.
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    it('shows the error text and keeps the header', async () => {
        open(RoutesPath.Root);

        expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
        expect(screen.getByRole('banner')).toBeInTheDocument();
    });
});
