// The sibling rule as this repository sets it (`siblings` in scripts/gate-tiers.json): a logic file
// needs a test beside it, a component or page file does not. The mechanism is tested in gatelaw
// (check-test-siblings.test.mjs); these cases pin what this repository's policy decides.
import { describe, expect, it } from 'vitest';

import { isSrcLogic, readPolicy } from './check-test-siblings.mjs';

const { policy, error } = readPolicy(process.cwd());

describe("this repository's sibling policy", () => {
    it('reads without an error', () => {
        expect(error).toBeUndefined();
        expect(policy).toBeDefined();
    });

    // Logic stays `.ts`: a missing test beside it is still reported at commit.
    it.each([
        'src/lib/format/formatDate.ts',
        'src/lib/api/safeFetch.ts',
        'src/hooks/a11y/useRouteFocus.ts',
        'src/pages/HomePage/useHomePage.ts',
        'src/store/auth/useAuthStore.ts',
        'src/router/guards.ts'
    ])('reports %s without a test', (file) => {
        expect(isSrcLogic(file, policy)).toBe(true);
    });

    // Pages and components are proven by their render and browser tests, so a new one is not blocked.
    it.each([
        'src/pages/BillingPage/BillingPage.tsx',
        'src/components/common/Badge/index.tsx',
        'src/components/layout/Sidebar/Sidebar.tsx',
        'src/hocs/WithGuard.tsx'
    ])('lets %s through without a test', (file) => {
        expect(isSrcLogic(file, policy)).toBe(false);
    });

    it('still exempts what the default list exempted', () => {
        for (const file of [
            'src/lib/format/formatDate.test.ts',
            'src/types/global.d.ts',
            'src/pages/HomePage/index.ts',
            'src/lib/i18n/constants.ts',
            'src/env.ts',
            'src/mocks/handlers.ts',
            'src/test/setup.ts'
        ]) {
            expect(isSrcLogic(file, policy), file).toBe(false);
        }
    });

    it('ignores a file outside src', () => {
        expect(isSrcLogic('scripts/helper.ts', policy)).toBe(false);
    });
});
