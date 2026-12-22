import { http, HttpResponse } from 'msw';

import type { Profile, ProfileFormValues } from '@/shared/api/profile';

// The fake API: unit tests run against it and `main.tsx` starts it in the browser in development.
// A test overrides one answer with `server.use(http.get('**/api/<path>', () => HttpResponse.json(...)))`.
// `**` lets the base URL vary. Sign in with test@example.com / password123. The profile lives in
// memory, so a page reload in development resets it.
let profile: Profile = { displayName: 'Test User', email: 'test@example.com', status: 'active' };

const unauthorized = (request: Request): Response | undefined =>
    request.headers.get('authorization') === null
        ? HttpResponse.json({ message: 'Sign in first' }, { status: 401 })
        : undefined;

export const handlers = [
    http.get('**/api/greeting', () => HttpResponse.json({ greeting: 'Hello from MSW' })),

    http.post('**/api/auth/login', async ({ request }) => {
        const body = (await request.json()) as { email: string; password: string };
        if (body.email === 'test@example.com' && body.password === 'password123') {
            return HttpResponse.json({ username: 'Test User', token: 'mock-jwt-token' });
        }
        return HttpResponse.json({ message: 'Invalid credentials' }, { status: 401 });
    }),

    http.get(
        '**/api/profile',
        ({ request }) => unauthorized(request) ?? HttpResponse.json(profile)
    ),

    http.put('**/api/profile', async ({ request }) => {
        const denied = unauthorized(request);
        if (denied) return denied;
        const values = (await request.json()) as ProfileFormValues;
        if (values.displayName === 'taken') {
            return HttpResponse.json({ message: 'That display name is taken' }, { status: 422 });
        }
        profile = { ...profile, ...values };
        return HttpResponse.json(profile);
    })
];
