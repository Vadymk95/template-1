// The case of verify-push.test.mjs that reads this repository's own gate-tiers.json and package.json:
// the stages the phase-0 push leaves out are the ones the full chain the push runs (the target of a
// phase-1 plan) has and `verify:scaffold:push` lacks. The other cases live in gatelaw, over fixture
// packages.
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { resolvePushPlan, skippedStages } from './verify-push.mjs';

const SCAFFOLD = 'verify:scaffold:push';

describe('skippedStages (derived from the two chains)', () => {
    it('in this repository, names every stage the full chain the push runs has and the scaffold chain lacks', () => {
        const { checks } = JSON.parse(readFileSync('scripts/gate-tiers.json', 'utf8'));
        const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'));
        // The plan names the chain the push runs, so the expected list and both calls use that one.
        const full = resolvePushPlan({ phase: 1, override: undefined, checks, scripts }).target;
        // A gate (a `verify*` stage with a chain, or an alias of one) wraps other stages and is opened
        // up; any other stage, `build` included, counts once under its own name.
        const stagesOf = (name) => {
            const own = checks[name]?.chain;
            const alias = /^npm run ([\w:-]+)$/.exec(scripts[name] ?? '')?.[1];
            const chain = own ?? (alias === undefined ? undefined : checks[alias]?.chain);
            return chain === undefined || !name.startsWith('verify')
                ? [name]
                : chain.split(' -> ').flatMap(stagesOf);
        };
        const kept = stagesOf(SCAFFOLD);
        const expected = stagesOf(full).filter((stage) => !kept.includes(stage));

        expect(scripts[full]).toBeDefined();
        expect(expected.length).toBeGreaterThan(0);
        expect(skippedStages({ checks, scripts, full, scaffold: SCAFFOLD })).toEqual(expected);
        expect(resolvePushPlan({ phase: 0, override: undefined, checks, scripts }).skipped).toEqual(
            expected
        );
    });
});
