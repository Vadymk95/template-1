import { z } from '@/shared/lib/zod';

import { request } from './client';

const SessionSchema = z.object({ username: z.string(), token: z.string() });

export const login = (credentials: { email: string; password: string }) =>
    request('/auth/login', SessionSchema, {
        method: 'POST',
        body: JSON.stringify(credentials)
    });
