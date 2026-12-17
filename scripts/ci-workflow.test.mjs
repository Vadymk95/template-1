// The shape of ci.yml, which the required checks depend on: a pull request runs `build`, and only a
// Dependabot pull request runs `verify`. A skipped required job reports success, so a stray `if` on the
// wrong job lets a pull request through unchecked, and a third job or a second trigger is cost nobody
// decided on. The workflow is read with the parser docs:check uses.
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { deriveWorkflowContexts } from './docs-check.mjs';

const WORKFLOW = '.github/workflows/ci.yml';
const DEPENDABOT_ONLY = "if: github.event.pull_request.user.login == 'dependabot[bot]'";
const NOT_DEPENDABOT = "if: github.event.pull_request.user.login != 'dependabot[bot]'";
// The chain a Dependabot pull request exists to run: what the push runs inside the whole gate. A
// constant, because the tier data names no CI script of its own.
const CI_GATE_STEP = 'npm run verify:ci';

/** The keys under `on:` (the trigger events), read from the part of the file before `jobs:`. */
const triggers = (text) => {
    const lines = text.split('\n');
    const start = lines.findIndex((line) => /^on:\s*$/.test(line));
    if (start === -1) return [];
    const keys = [];
    for (const line of lines.slice(start + 1)) {
        if (/^\S/.test(line)) break;
        const key = /^ {4}([\w-]+):/.exec(line)?.[1];
        if (key !== undefined) keys.push(key);
    }
    return keys;
};

/** The lines of one job (id at four spaces) up to the next job. */
const jobBlock = (text, id) => {
    const lines = text.split('\n');
    const start = lines.findIndex((line) => line === `    ${id}:`);
    if (start === -1) return [];
    const next = lines.findIndex((line, index) => index > start && /^ {4}[\w-]+:\s*$/.test(line));
    return lines.slice(start, next === -1 ? lines.length : next);
};

/** The job's own `if:` condition (eight spaces), or undefined. */
const jobCondition = (text, id) =>
    jobBlock(text, id)
        .find((line) => /^ {8}if:/.test(line))
        ?.trim();

/** True when build reads verify's condition with the operator turned around. */
const opposite = (text) =>
    jobCondition(text, 'verify')?.replace(' == ', ' != ') === jobCondition(text, 'build');

/** The `fetch-depth` of the job's checkout step, or undefined. */
const checkoutDepth = (text, id) => {
    const lines = jobBlock(text, id);
    const start = lines.findIndex((line) => /uses: actions\/checkout@/.test(line));
    if (start === -1) return undefined;
    const end = lines.findIndex((line, index) => index > start && /^ {12}- /.test(line));
    const own = lines.slice(start, end === -1 ? lines.length : end);
    return /^\s+fetch-depth: (\d+)\s*$/m.exec(own.join('\n'))?.[1];
};

/** The `run:` commands written on one line in the job (a block scalar's body is not read). */
const runCommands = (text, id) =>
    jobBlock(text, id)
        .map((line) => /^\s+(?:- )?run: (.+)$/.exec(line)?.[1]?.trim())
        .filter((command) => command !== undefined);

/**
 * True when the job runs gitleaks over git history (the `git` subcommand, not a directory scan) and
 * fails on a leak: with `--exit-code 0` the scan can never turn the job red.
 */
const scansHistory = (text, id) =>
    jobBlock(text, id).some(
        (line) =>
            !/^\s*#/.test(line) && /gitleaks"? git\s/.test(line) && /--exit-code 1(\s|$)/.test(line)
    );

/** The `key:` of the step named `name` in the job, or undefined. */
const stepKey = (text, id, name) => {
    const lines = jobBlock(text, id);
    const start = lines.findIndex((line) => line.trim() === `- name: ${name}`);
    if (start === -1) return undefined;
    const end = lines.findIndex((line, index) => index > start && /^ {12}- /.test(line));
    const own = lines.slice(start, end === -1 ? lines.length : end);
    return /^\s+key: (.+)$/m.exec(own.join('\n'))?.[1];
};

/**
 * True when the Playwright browser cache in `verify` is keyed on the installed @playwright/test, and
 * not on a hash of the whole lock file. The job runs only for Dependabot pull requests and each one
 * changes the lock file, so a lock-file key can never hit. The install step has to come first: the
 * hash reads a file `npm ci` creates.
 */
const cacheKeyedOnPlaywrightVersion = (text) => {
    const key = stepKey(text, 'verify', 'Cache Playwright browsers') ?? '';
    const job = jobBlock(text, 'verify').join('\n');
    const install = job.indexOf('run: npm ci');
    return (
        key.includes("hashFiles('node_modules/@playwright/test/package.json')") &&
        !key.includes('package-lock.json') &&
        install !== -1 &&
        install < job.indexOf('- name: Cache Playwright browsers')
    );
};

const real = readFileSync(path.join(process.cwd(), WORKFLOW), 'utf8');

describe('ci.yml', () => {
    it('triggers on a pull request and on nothing else', () => {
        expect(triggers(real)).toEqual(['pull_request']);
    });

    it('has exactly the jobs build and verify, each named by its id', () => {
        const { contexts, undecidable } = deriveWorkflowContexts(real);
        expect(contexts.toSorted()).toEqual(['build', 'verify']);
        expect(undecidable).toEqual([]);
    });

    it('runs verify for a Dependabot pull request only', () => {
        expect(jobCondition(real, 'verify')).toBe(DEPENDABOT_ONLY);
    });

    it('keeps build off a Dependabot pull request, where verify already builds and scans', () => {
        expect(jobCondition(real, 'build')).toBe(NOT_DEPENDABOT);
    });

    it('reads one author expression in both conditions, with opposite operators', () => {
        expect(opposite(real)).toBe(true);
    });

    it('checks out the whole history in build, which the secret scan reads', () => {
        expect(checkoutDepth(real, 'build')).toBe('0');
    });

    it('scans the git history with gitleaks in build', () => {
        expect(scansHistory(real, 'build')).toBe(true);
    });

    it('runs the CI gate chain in verify', () => {
        expect(runCommands(real, 'verify')).toContain(CI_GATE_STEP);
    });

    it('keys the Playwright browser cache on the locked @playwright/test version', () => {
        expect(cacheKeyedOnPlaywrightVersion(real)).toBe(true);
    });

    it('cancels a superseded run of the same pull request', () => {
        expect(real).toMatch(/^concurrency:\n(?: {4}.+\n)*? {4}cancel-in-progress: true$/m);
    });
});

/* Each case below breaks one fact of the real file in memory and names what must notice. */
describe('the shape checks above notice a broken workflow', () => {
    const breakFact = (from, to) => {
        expect(real, `the fixture needs ${from}`).toContain(from);
        return real.replace(from, to);
    };

    it('a push trigger', () => {
        const text = breakFact(
            'pull_request:\n        branches: [main, master]\n',
            'pull_request:\n        branches: [main, master]\n    push:\n        branches: [main, master]\n'
        );
        expect(triggers(text)).not.toEqual(['pull_request']);
    });

    it('a third job', () => {
        const text = `${real}\n    extra:\n        runs-on: ubuntu-latest\n`;
        expect(deriveWorkflowContexts(text).contexts.toSorted()).not.toEqual(['build', 'verify']);
    });

    it('a job name that differs from its id', () => {
        const text = breakFact('    build:\n', '    build:\n        name: Build\n');
        expect(deriveWorkflowContexts(text).contexts).not.toContain('build');
    });

    it('verify without its Dependabot condition', () => {
        const text = breakFact(DEPENDABOT_ONLY, "if: github.event.pull_request.user.login != 'x'");
        expect(jobCondition(text, 'verify')).not.toBe(DEPENDABOT_ONLY);
    });

    it('build without its condition, or with another one', () => {
        const without = breakFact(`        ${NOT_DEPENDABOT}\n`, '');
        expect(jobCondition(without, 'build')).toBeUndefined();
        const flipped = breakFact(NOT_DEPENDABOT, DEPENDABOT_ONLY);
        expect(jobCondition(flipped, 'build')).not.toBe(NOT_DEPENDABOT);
        const actor = breakFact(NOT_DEPENDABOT, "if: github.actor != 'dependabot[bot]'");
        expect(jobCondition(actor, 'build')).not.toBe(NOT_DEPENDABOT);
        expect(opposite(actor)).toBe(false);
    });

    it('a shallow checkout in build', () => {
        const text = breakFact('fetch-depth: 0', 'fetch-depth: 1');
        expect(checkoutDepth(text, 'build')).not.toBe('0');
    });

    it('a gate step in verify that is not the CI chain', () => {
        const text = breakFact(`run: ${CI_GATE_STEP}`, 'run: npm run build');
        expect(runCommands(text, 'verify')).not.toContain(CI_GATE_STEP);
    });

    it('a build job that no longer runs gitleaks over the history', () => {
        const text = breakFact(
            '"${RUNNER_TEMP}/gitleaks" git --redact --verbose --exit-code 1\n',
            ''
        );
        expect(scansHistory(text, 'build')).toBe(false);
    });

    it('a Playwright cache keyed on the whole lock file', () => {
        const text = breakFact(
            "hashFiles('node_modules/@playwright/test/package.json')",
            "hashFiles('package-lock.json')"
        );
        expect(cacheKeyedOnPlaywrightVersion(text)).toBe(false);
    });

    it('a Playwright cache read before the dependencies are installed', () => {
        // `build` installs the same way, so the line is changed in `verify` only.
        const [head, tail] = breakFact('\n    verify:\n', '\n    verify:\n').split(
            '\n    verify:\n'
        );
        const text = `${head}\n    verify:\n${tail.replace('run: npm ci --ignore-scripts', 'run: npm run lint')}`;
        expect(cacheKeyedOnPlaywrightVersion(text)).toBe(false);
    });

    it('a gitleaks run that exits 0 on a leak', () => {
        const text = breakFact('--verbose --exit-code 1', '--verbose --exit-code 0');
        expect(scansHistory(text, 'build')).toBe(false);
    });
});
