/// <reference types="vitest" />
import { mergeConfig } from 'vite';
import { defineConfig } from 'vitest/config';

import viteConfigFn from './vite.config.ts';

const viteConfig =
    typeof viteConfigFn === 'function'
        ? viteConfigFn({ command: 'build', mode: 'test' })
        : viteConfigFn;

// Where each test file runs. The environment follows the path, not a pragma in each file: jsdom costs
// setup time that a test of a script or a config never uses, and a new test under `scripts/` or
// `vite-plugins/` lands in node with no edit while a new one under `src/` keeps the DOM.
// `scripts/**` is deliberately `.mjs`: it sits outside every tsconfig
// project, so a `.ts` test there would fail ESLint's project service.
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
