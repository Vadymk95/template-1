// The case of mutation-changed.test.mjs that reads this repository's own stryker config. The cases
// that run the script over throwaway git repositories live in gatelaw.
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const liveConfig = JSON.parse(
    readFileSync(path.join(process.cwd(), 'stryker.config.json'), 'utf8')
);

/* ---------------------------------------------------------------- scope matching */

// One row per pattern of the live `mutate` list: a path it matches and one it does not.
const SCOPE_ROWS = {
    'src/**/*.{ts,tsx}': ['src/lib/deep/a.tsx', 'src/lib/a.css'],
    '!src/**/*.test.*': ['src/lib/a.test.ts', 'src/lib/a.ts'],
    '!src/test/**': ['src/test/setup/a.ts', 'src/testing/a.ts'],
    '!src/env.ts': ['src/env.ts', 'src/lib/env.ts'],
    '!src/main.tsx': ['src/main.tsx', 'src/lib/main.tsx'],
    '!src/components/ui/**': ['src/components/ui/button.tsx', 'src/components/common/a.tsx'],
    '!src/pages/**/index.ts': ['src/pages/Home/index.ts', 'src/pages/Home/useHome.ts'],
    '!src/**/*.d.ts': ['src/types/a.d.ts', 'src/types/a.ts']
};

describe('inScope', () => {
    it('has a row for every pattern the live stryker config uses', () => {
        expect(
            Object.keys(SCOPE_ROWS),
            'stryker.config.json `mutate` changed: add or drop the matching row in SCOPE_ROWS'
        ).toEqual(liveConfig.mutate);
    });
});
