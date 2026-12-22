import { describe, expect, it } from 'vitest';

import { ProfileSchema } from './profile';

describe('ProfileSchema', () => {
    it('reads a status the app does not know as "unknown" instead of failing the answer', () => {
        const answer = { displayName: 'Test User', email: 'test@example.com', status: 'banned' };

        expect(ProfileSchema.parse(answer)).toEqual({ ...answer, status: 'unknown' });
    });
});
