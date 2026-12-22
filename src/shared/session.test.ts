import { describe, expect, it } from 'vitest';

import { queryClient } from '@/shared/lib/queryClient';

import { getToken, signOut, useSession } from './session';

describe('session', () => {
    it('signing out drops the token and clears the query cache', () => {
        useSession.getState().signIn('Test User', 'token-123');
        queryClient.setQueryData(['profile'], { displayName: 'Test User' });
        expect(getToken()).toBe('token-123');

        signOut();

        expect(getToken()).toBeNull();
        expect(queryClient.getQueryData(['profile'])).toBeUndefined();
    });
});
