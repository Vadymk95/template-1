import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';

import { getToken, signOut } from '@/shared/session';
import { server } from '@/test/server';
import { renderWithProviders } from '@/test/test-utils';

import LoginPage from './LoginPage';

const signInWith = async (email: string, password: string): Promise<void> => {
    const user = userEvent.setup();
    renderWithProviders(
        <MemoryRouter>
            <LoginPage />
        </MemoryRouter>
    );
    await user.type(screen.getByLabelText(/email address/i), email);
    await user.type(screen.getByLabelText(/password/i), password);
    await user.click(screen.getByRole('button', { name: /sign in/i }));
};

afterEach(signOut);

describe('LoginPage', () => {
    it('names the minimum when the password is one character short, and sends nothing', async () => {
        await signInWith('test@example.com', '1234567');

        expect(await screen.findByText('At least 8 characters')).toBeInTheDocument();
        expect(getToken()).toBeNull();
    });

    it('rejects a malformed email', async () => {
        await signInWith('not-an-email', 'password123');

        expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    });

    it('stores the session when the server accepts the credentials', async () => {
        await signInWith('test@example.com', 'password123');

        await waitFor(() => {
            expect(getToken()).toBe('mock-jwt-token');
        });
    });

    it('says the credentials are invalid on a 401', async () => {
        await signInWith('test@example.com', 'wrong-password');

        expect(await screen.findByText(/invalid email or password/i)).toBeInTheDocument();
    });

    it('shows the generic error on any other failure', async () => {
        server.use(http.post('**/api/auth/login', () => HttpResponse.json({}, { status: 500 })));

        await signInWith('test@example.com', 'password123');

        expect(await screen.findByText('An unexpected error occurred.')).toBeInTheDocument();
    });
});
