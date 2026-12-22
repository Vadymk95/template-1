import { queryOptions } from '@tanstack/react-query';

import { z } from '@/shared/lib/zod';

import { request } from './client';

const DISPLAY_NAME_MAX = 40;

// What the user edits. The profile form validates with it and the server answer extends it, so the
// rules and the types live here once.
export const ProfileFormSchema = z.object({
    displayName: z
        .string()
        .min(1, 'Display name is required')
        .max(DISPLAY_NAME_MAX, `At most ${String(DISPLAY_NAME_MAX)} characters`),
    email: z.string().min(1, 'Email is required').pipe(z.email('Enter a valid email address'))
});

export type ProfileFormValues = z.infer<typeof ProfileFormSchema>;

// A status the app does not know yet (the server added one) reads as `unknown` instead of failing the
// whole answer.
const STATUSES = ['active', 'suspended', 'closed', 'unknown'] as const;

export const ProfileSchema = ProfileFormSchema.extend({
    status: z.enum(STATUSES).catch('unknown')
});

export type Profile = z.infer<typeof ProfileSchema>;

export const profileKey = ['profile'] as const;

export const profileOptions = () =>
    queryOptions({
        queryKey: profileKey,
        queryFn: ({ signal }) => request('/profile', ProfileSchema, { signal })
    });

export const saveProfile = (values: ProfileFormValues) =>
    request('/profile', ProfileSchema, { method: 'PUT', body: JSON.stringify(values) });
