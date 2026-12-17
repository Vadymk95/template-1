/// <reference types="vitest" />
import path from 'node:path';

import { mergeConfig } from 'vite';
import { defineConfig } from 'vitest/config';

import viteConfigFn from './vite.config.ts';

const viteConfig =
    typeof viteConfigFn === 'function'
        ? viteConfigFn({ command: 'build', mode: 'test' })
        : viteConfigFn;

// Characters picomatch reads as pattern syntax: in a literal path each one has to be escaped.
const GLOB_SYNTAX = /[\\()[\]{}!+@*?|]/g;

// The files that make `vitest run --changed` run the WHOLE suite instead of the tests the import graph
// reaches: the manifest and the runner's own config, neither of which is part of that graph. The
// runner's defaults (`**/package.json/**`, `**/{vitest,vite}.config.*/**`) never match the config file
// itself, and a `**` does not cross a dot-directory, so a checkout under `.worktrees/` matched nothing.
// A literal path anchored at the checkout matches from wherever it lives; the only wildcard is the
// config file's extension. The vite config is in the list because this config merges it.
// The DOM project's setup file is listed here itself: the runner adds a ROOT `setupFiles` entry to the
// triggers, but this one sits in a project (the node project must not load it), and an edit to it can
// change every DOM test.
export const forceRerunTriggersFor = (root: string): string[] => {
    const anchor = root.split(path.sep).join('/').replace(GLOB_SYNTAX, '\\$&');

    return [`${anchor}/package.json`, `${anchor}/{vitest,vite}.config.*`, `${anchor}/${DOM_SETUP}`];
};

// Where each test file runs. The environment follows the path, not a pragma in each file: jsdom costs
// setup time that a test of a script or a config never uses, and a new test under `scripts/` or
// `vite-plugins/` lands in node with no edit while a new one under `src/` keeps the DOM.
// `scripts/**` is deliberately `.mjs`: it sits outside every tsconfig
// project, so a `.ts` test there would fail ESLint's project service.
// Both lists start at the repo root: a pattern that starts with `**` would reach into the sandbox a failed
// Stryker run leaves behind (`scripts/mutation-scope.test.mjs`).
const DOM_SETUP = 'src/test/setup.ts';
const DOM_TESTS = ['src/**/*.{test,spec}.{ts,tsx}'];
const NODE_TESTS = [
    'vite-plugins/**/*.{test,spec}.{ts,tsx}',
    'scripts/**/*.{test,spec}.mjs',
    // Pure helpers shared by the Playwright specs. `.test.ts` here runs in Vitest and
    // `.spec.ts` runs in Playwright — the two runners must not collect each other's files,
    // which is why both configs carry the matching ignore. The two that need a DOM say so
    // with `// @vitest-environment jsdom` on the first line.
    'e2e/support/**/*.test.ts'
];

export default mergeConfig(
    viteConfig,
    defineConfig({
        test: {
            globals: true,
            // Vitest defaults this to `!isCI`, which lets a stray `.only` pass every local gate.
            allowOnly: false,
            // Vitest keeps a mock's calls and implementation from one test to the next by default.
            // Resetting before each test returns a mock to the implementation it was created with, so
            // the order of the tests in a file cannot decide a verdict.
            mockReset: true,
            // The DOM project's setup file is in this list (see `forceRerunTriggersFor`).
            forceRerunTriggers: forceRerunTriggersFor(import.meta.dirname),
            coverage: {
                provider: 'v8',
                // text-summary: the four totals in the terminal, json-summary: CI badge/diff, lcov: Codecov/Coveralls, html: local drill-down
                reporter: ['text-summary', 'json-summary', 'lcov', 'html'],
                // Explicit include ensures ALL src files appear in the report —
                // not just those imported by tests. Prevents inflated coverage %.
                // It stays `src/**`, so build tooling cannot inflate or dilute the thresholds.
                include: ['src/**'],
                exclude: [
                    'src/test/**',
                    'src/env.ts',
                    // Entry: i18n boot + providers — integration-tested manually; keeps thresholds honest vs untestable orchestration.
                    'src/main.tsx',
                    'src/components/ui/**',
                    // Lazy-only barrels — real pages are covered via `*.tsx` modules and route tests.
                    'src/pages/**/index.ts',
                    '**/*.d.ts',
                    '**/*.config.{ts,js}'
                ],
                reportsDirectory: './coverage',
                // Raise thresholds incrementally — each new feature should add tests.
                // CI fails if coverage drops below these numbers.
                thresholds: {
                    statements: 57,
                    lines: 57,
                    functions: 48,
                    branches: 48
                }
            },
            // No root `include`: an inline project with `extends: true` MERGES array options with the root's,
            // so a root list would put every file in both projects. Each project names its own, and only the
            // DOM project loads the setup (RTL, jest-dom, the MSW server): a node test never uses them.
            projects: [
                {
                    extends: true,
                    test: {
                        name: 'dom',
                        environment: 'jsdom',
                        include: DOM_TESTS,
                        setupFiles: [`./${DOM_SETUP}`]
                    }
                },
                {
                    extends: true,
                    test: {
                        name: 'node',
                        environment: 'node',
                        include: NODE_TESTS
                    }
                }
            ]
        }
    })
);
