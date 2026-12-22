import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it } from 'vitest';

import { z } from '@/shared/lib/zod';
import { signOut, useSession } from '@/shared/session';
import { server } from '@/test/server';

import { API_URL, ApiError, request } from './client';

const url = `${API_URL}/probe`;
const Body = z.object({ value: z.number() });

afterEach(signOut);

describe('request', () => {
    it('sends the token while signed in, none while signed out, and returns the parsed body', async () => {
        const seen: (string | null)[] = [];
        server.use(
            http.get(url, ({ request: req }) => {
                seen.push(req.headers.get('authorization'));
                return HttpResponse.json({ value: 42 });
            })
        );

        await expect(request('/probe', Body)).resolves.toEqual({ value: 42 });
        useSession.getState().signIn('Test User', 'token-123');
        await request('/probe', Body);

        expect(seen).toEqual([null, 'Bearer token-123']);
    });

    it.each([
        ['message', { message: 'nope' }, 'nope'],
        ['error string', { error: 'flat' }, 'flat'],
        ['nested error', { error: { message: 'nested' } }, 'nested'],
        ['empty object', {}, /./]
    ])(
        'turns a non-2xx answer with a %s into an ApiError with the status',
        async (_, body, message) => {
            server.use(http.get(url, () => HttpResponse.json(body, { status: 422 })));

            const error = await request('/probe', Body).catch((e: unknown) => e);

            expect(error).toBeInstanceOf(ApiError);
            expect(error).toMatchObject({ status: 422, message: expect.stringMatching(message) });
        }
    );

    it('turns a non-JSON error page into an ApiError too', async () => {
        server.use(http.get(url, () => new HttpResponse('<html>502</html>', { status: 502 })));

        await expect(request('/probe', Body)).rejects.toMatchObject({ status: 502 });
    });

    it('rejects a body that does not match the schema', async () => {
        server.use(http.get(url, () => HttpResponse.json({ value: 'forty-two' })));

        await expect(request('/probe', Body)).rejects.toThrow();
    });

    it('accepts an empty 204 when the schema allows it', async () => {
        server.use(http.get(url, () => new HttpResponse(null, { status: 204 })));

        await expect(request('/probe', z.undefined())).resolves.toBeUndefined();
    });

    it('passes an abort through', async () => {
        server.use(http.get(url, () => HttpResponse.json({ value: 1 })));
        const controller = new AbortController();
        controller.abort();

        await expect(request('/probe', Body, { signal: controller.signal })).rejects.toMatchObject({
            name: 'AbortError'
        });
    });
});
