import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { signOut, useSession } from '@/shared/session';
import { server } from '@/test/server';
import { renderWithProviders } from '@/test/test-utils';

import ProfilePage from './ProfilePage';

beforeEach(() => {
    useSession.getState().signIn('Test User', 'token-123');
});

afterEach(signOut);

describe('ProfilePage', () => {
    it('keeps the submitted value while the save is pending, then shows the saved one', async () => {
        let release = (): void => undefined;
        const held = new Promise<void>((resolve) => {
            release = resolve;
        });
        server.use(
            http.put('**/api/profile', async () => {
                await held;
                return HttpResponse.json({
                    displayName: 'New Name',
                    email: 'test@example.com',
                    status: 'active'
                });
            })
        );
        const user = userEvent.setup();
        renderWithProviders(<ProfilePage />);

        const displayName = await screen.findByLabelText('Display name');
        await user.clear(displayName);
        await user.type(displayName, 'new name');
        await user.click(screen.getByRole('button', { name: 'Save' }));
        await screen.findByRole('button', { name: 'Saving…' });

        await user.type(displayName, ' typed while pending');
        expect(displayName).toHaveValue('new name');

        release();
        expect(await screen.findByText('Profile saved')).toBeInTheDocument();
        expect(displayName).toHaveValue('New Name');
    });

    it('drops the saved message when a later save is refused, and keeps the typed text', async () => {
        const user = userEvent.setup();
        renderWithProviders(<ProfilePage />);

        const displayName = await screen.findByLabelText('Display name');
        await user.clear(displayName);
        await user.type(displayName, 'new name');
        await user.click(screen.getByRole('button', { name: 'Save' }));
        expect(await screen.findByRole('status')).toHaveTextContent('Profile saved');

        await user.clear(displayName);
        await user.type(displayName, 'taken');
        await user.click(screen.getByRole('button', { name: 'Save' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('That display name is taken');
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
        expect(displayName).toHaveValue('taken');
    });
});
