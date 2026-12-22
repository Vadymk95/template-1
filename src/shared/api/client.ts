import { env } from '@/shared/lib/env';
import type { z } from '@/shared/lib/zod';
import { getToken } from '@/shared/session';

// Development talks to a local server; a production build calls the same origin it is served from.
// `vite.config.ts` applies the same rule to the CSP.
export const API_URL =
    env.VITE_API_URL ?? (import.meta.env.PROD ? '/api' : 'http://localhost:3001/api');

const HTTP_NO_CONTENT = 204;

export class ApiError extends Error {
    // Declared separately: parameter properties are forbidden with erasableSyntaxOnly
    readonly status: number;

    constructor(status: number, message: string) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
    }
}

// Servers answer `{ message }`, `{ error }` or `{ error: { message } }`; take whichever is there.
const serverMessage = (body: unknown): string | undefined => {
    if (typeof body !== 'object' || body === null) return undefined;
    const { message, error } = body as { message?: unknown; error?: unknown };
    if (typeof message === 'string') return message;
    if (typeof error === 'string') return error;
    return typeof error === 'object' && error !== null
        ? serverMessage({ message: (error as { message?: unknown }).message })
        : undefined;
};

const failure = async (response: Response): Promise<ApiError> => {
    const body: unknown = await response.json().catch(() => undefined);
    const message =
        serverMessage(body) ?? (response.statusText || `HTTP ${String(response.status)}`);
    return new ApiError(response.status, message);
};

/**
 * The one way to call the API: sends the token and JSON, turns a non-2xx answer into `ApiError`
 * (status and the server's message) and checks the body against `schema`, whose type the caller gets.
 * An empty 204 is checked as `undefined`; `init.signal` aborts the request.
 */
export const request = async <T>(
    path: string,
    schema: z.ZodType<T>,
    init: Omit<RequestInit, 'headers'> & { headers?: Record<string, string> } = {}
): Promise<T> => {
    const token = getToken();
    const response = await fetch(`${API_URL}${path}`, {
        ...init,
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...init.headers
        }
    });
    if (!response.ok) throw await failure(response);

    const body: unknown = response.status === HTTP_NO_CONTENT ? undefined : await response.json();
    return schema.parse(body);
};
