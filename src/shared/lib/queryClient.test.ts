import { describe, expect, it } from 'vitest';

import { createQueryClient } from './queryClient';

const retryRule = (): ((failureCount: number, error: unknown) => boolean) => {
    const { retry } = createQueryClient().getDefaultOptions().queries ?? {};
    if (typeof retry !== 'function') throw new Error('the default retry is not a function');
    return retry as (failureCount: number, error: unknown) => boolean;
};

describe('the default retry rule', () => {
    it.each([
        ['a client error (499)', 0, { status: 499 }, false],
        ['the first server error (500)', 0, { status: 500 }, true],
        ['a server error at the cap', 2, { status: 503 }, false],
        ['an error with no status (offline)', 0, new Error('offline'), true]
    ])('on %s', (_, failureCount, error, retries) => {
        expect(retryRule()(failureCount, error)).toBe(retries);
    });
});
