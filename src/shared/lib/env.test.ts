import { describe, expect, it } from 'vitest';

import { env } from '@/shared/lib/env';
import { z } from '@/shared/lib/zod';

describe('env', () => {
    it('leaves the mock server on unless VITE_ENABLE_MSW says otherwise', () => {
        expect(env.VITE_ENABLE_MSW).toBe(true);
    });

    it('runs zod without its JIT, so the shipped CSP needs no unsafe-eval', () => {
        expect(z.core.globalConfig.jitless).toBe(true);
    });
});
