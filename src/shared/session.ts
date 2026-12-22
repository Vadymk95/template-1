import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { queryClient } from '@/shared/lib/queryClient';

// Demo session: the bearer token sits in localStorage so a reload keeps you signed in. A real product
// keeps the session token in an HttpOnly cookie the app never reads.
interface SessionState {
    username: string | null;
    token: string | null;
    signIn: (username: string, token: string) => void;
}

export const useSession = create<SessionState>()(
    persist(
        (set) => ({
            username: null,
            token: null,
            signIn: (username, token) => {
                set({ username, token });
            }
        }),
        { name: 'session' }
    )
);

export const isSignedIn = (state: SessionState): boolean => state.token !== null;

// The API client reads the token here; it never subscribes.
export const getToken = (): string | null => useSession.getState().token;

// The cache goes with the session, or the next user sees the previous user's data.
export const signOut = (): void => {
    useSession.setState({ username: null, token: null });
    queryClient.clear();
};
