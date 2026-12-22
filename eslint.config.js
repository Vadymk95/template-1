import path from 'node:path';

import eslintComments from '@eslint-community/eslint-plugin-eslint-comments';
import js from '@eslint/js';
import queryPlugin from '@tanstack/eslint-plugin-query';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import betterTailwindcss from 'eslint-plugin-better-tailwindcss';
import i18next from 'eslint-plugin-i18next';
import pluginImport from 'eslint-plugin-import-x';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import prettierRecommended from 'eslint-plugin-prettier/recommended';
import pluginReact from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import reactWebApi from 'eslint-plugin-react-web-api';
import tailwind from 'eslint-plugin-tailwindcss';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/** The stylesheet both Tailwind lint rule families read. */
const TAILWIND_ENTRY = './src/index.css';

// A rule's options in a later block REPLACE the earlier ones, never merge. So `no-restricted-imports` is
// built here and each block that sets it passes its own patterns.
const noRestrictedImports = ({ paths = [], patterns = [] } = {}) => [
    'error',
    {
        paths: [
            {
                name: 'react',
                importNames: ['FC'],
                message:
                    "Use 'FunctionComponent' instead: const MyComponent: FunctionComponent<Props> = ({ ... }) => { ... }"
            },
            ...paths
        ],
        patterns
    }
];

const parentRelativeImports = {
    group: ['../*', '../../*', '../../../*', '../../../../*'],
    message:
        'Use the `@/` alias for code under `src/`, or `@locales/` for JSON under `public/locales/`, instead of parent-relative imports.'
};

// `src/shared/lib/zod.ts` turns zod's JIT off, and zod reads that switch when the first object schema is
// built. A module that imports `zod` itself can build a schema first, and the shipped CSP then blocks
// the `new Function` probe.
const zodMessage =
    "Import `z` from '@/shared/lib/zod', not from 'zod': that module turns zod's JIT off before any schema is built (the shipped CSP has no 'unsafe-eval').";
const zodImports = {
    paths: [{ name: 'zod', message: zodMessage }],
    patterns: [parentRelativeImports, { group: ['zod/**'], message: zodMessage }]
};

// A page is a screen of its own: it may not import another page, by alias or as a sibling.
const pageImports = {
    group: ['@/pages/*', '**/*Page'],
    message: 'A page does not import another page. Move what they share into `src/shared`.'
};

const hex = '#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\\b';

export default defineConfig([
    globalIgnores([
        'dist',
        'coverage',
        'public/mockServiceWorker.js',
        'test-results/**',
        'playwright-report/**',
        'blob-report/**',
        'playwright/.cache/**',
        // Not product code; a throwaway script left in `.cursor/` must not red the lint.
        '.cursor',
        // A worktree under the root is a second checkout, and the ignores above are root-anchored.
        '.claude/worktrees'
    ]),
    {
        files: ['**/*.{ts,tsx}'],
        plugins: {
            i18next,
            'jsx-a11y': jsxA11y,
            react: pluginReact,
            'react-web-api': reactWebApi
        },
        extends: [
            js.configs.recommended,
            // strictTypeChecked adds the type-aware rules (no-floating-promises, prefer-nullish-coalescing, ...).
            tseslint.configs.strictTypeChecked,
            ...tseslint.configs.stylisticTypeChecked,
            reactHooks.configs.flat['recommended-latest'],
            reactRefresh.configs.vite,
            queryPlugin.configs['flat/recommended'],
            pluginImport.flatConfigs.recommended,
            pluginReact.configs.flat.recommended,
            // Removes react/react-in-jsx-scope (new JSX transform, no React import needed)
            pluginReact.configs.flat['jsx-runtime'],
            prettierRecommended
        ],
        languageOptions: {
            ecmaVersion: 'latest',
            globals: { ...globals.browser, ...globals.node },
            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname
            }
        },
        settings: {
            // A literal, NOT 'detect': detection calls an API ESLint 10 removed (see the last block).
            react: { version: '19.3' },
            // import-x needs the `resolver-next` contract; the legacy `resolver` key throws.
            'import-x/resolver-next': [
                createTypeScriptImportResolver({
                    alwaysTryTypes: true,
                    // Anchored here like `tsconfigRootDir`: a relative path is read from the folder lint
                    // started in, and from any other folder every `@/` import stops resolving.
                    project: path.join(import.meta.dirname, 'tsconfig.json')
                })
            ]
        },
        rules: {
            'import-x/order': [
                'error',
                {
                    groups: ['builtin', 'external', 'internal', ['parent', 'sibling', 'index']],
                    pathGroups: [
                        { pattern: 'tailwindcss/**', group: 'external', position: 'before' },
                        { pattern: '@/**', group: 'internal', position: 'before' }
                    ],
                    pathGroupsExcludedImportTypes: ['builtin'],
                    alphabetize: { order: 'asc', caseInsensitive: true },
                    'newlines-between': 'always'
                }
            ],

            // A listener, timer, observer or request that outlives its component keeps running after
            // unmount and holds the component's state.
            'react-web-api/no-leaked-event-listener': 'error',
            'react-web-api/no-leaked-fetch': 'error',
            'react-web-api/no-leaked-intersection-observer': 'error',
            'react-web-api/no-leaked-interval': 'error',
            'react-web-api/no-leaked-resize-observer': 'error',
            'react-web-api/no-leaked-timeout': 'error',

            // Use `src/shared/lib/logger.ts`: a console call left in code is production noise.
            'no-console': 'error',
            eqeqeq: 'error',
            // Raw HTML injection is an XSS door; the CSP is the second lock, not the first.
            'react/no-danger': 'error',
            // A swallowed error ships silently: handle it or say why doing nothing is deliberate.
            'no-empty': ['error', { allowEmptyCatch: false }],

            // Literals go in a named constant (`constants.ts` and `paths.ts` are exempt below).
            // `type Gap = 3 | 5` is a name already; the same union written inline still counts.
            '@typescript-eslint/no-magic-numbers': [
                'error',
                {
                    ignore: [-1, 0, 1, 2, 60, 100, 1000],
                    ignoreEnums: true,
                    ignoreReadonlyClassProperties: true,
                    ignoreArrayIndexes: true,
                    ignoreDefaultValues: true,
                    ignoreTypeIndexes: true,
                    ignoreNumericLiteralTypes: true
                }
            ],

            // Layers: `shared` imports neither `pages` nor `app`; `pages` does not import `app`.
            // Page to page is banned in the `no-restricted-imports` block for `src/pages` below.
            'import-x/no-restricted-paths': [
                'error',
                {
                    zones: [
                        {
                            target: './src/shared',
                            from: ['./src/pages', './src/app'],
                            message: 'Layer inversion: `shared` must not import `pages` or `app`.'
                        },
                        {
                            target: './src/pages',
                            from: './src/app',
                            message: 'Layer inversion: `pages` must not import `app`.'
                        }
                    ]
                }
            ],
            'no-restricted-imports': noRestrictedImports({ patterns: [parentRelativeImports] }),
            'import-x/no-cycle': 'error',
            // Arrow functions, not declarations: const X: FunctionComponent = () => {}
            'func-style': ['error', 'expression'],

            '@typescript-eslint/consistent-type-imports': [
                'error',
                { prefer: 'type-imports', fixStyle: 'inline-type-imports' }
            ],
            '@typescript-eslint/no-import-type-side-effects': 'error',
            '@typescript-eslint/switch-exhaustiveness-check': 'error',
            '@typescript-eslint/no-unused-vars': [
                'error',
                { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }
            ],
            // Every named function declares its output: a variable type (const X: FunctionComponent<Props>)
            // or a return type. Inline callbacks stay free; inputs are covered by `strict`.
            '@typescript-eslint/explicit-function-return-type': [
                'error',
                {
                    allowExpressions: true,
                    allowTypedFunctionExpressions: true,
                    allowHigherOrderFunctions: true,
                    allowIIFEs: true
                }
            ],
            // Property style (`onSelect: (id: string) => void`) gets strict parameter checks; method
            // style is checked bivariantly and can hide unsound narrowing.
            '@typescript-eslint/method-signature-style': ['error', 'property'],

            'react/no-array-index-key': 'error',
            'react/no-unstable-nested-components': 'error',
            'react/jsx-no-useless-fragment': ['error', { allowExpressions: true }],
            'react/self-closing-comp': ['error', { component: true, html: false }],
            'react/prop-types': 'off',

            'prettier/prettier': ['error', { trailingComma: 'none' }],
            ...jsxA11y.configs.recommended.rules,

            // The gate runs with --max-warnings 0, so this warning still blocks. `jsx-text-only` flags
            // plain text directly inside JSX, the mode with the fewest false positives.
            'i18next/no-literal-string': ['warn', { mode: 'jsx-text-only' }]
        }
    },
    // Every module under `src` takes `z` from `src/shared/lib/zod.ts`, the one exception.
    {
        files: ['src/**/*.{ts,tsx}'],
        ignores: ['src/shared/lib/zod.ts'],
        rules: { 'no-restricted-imports': noRestrictedImports(zodImports) }
    },
    {
        files: ['src/pages/**/*.{ts,tsx}'],
        // A page's own test imports the page.
        ignores: ['**/*.test.*'],
        rules: {
            'no-restricted-imports': noRestrictedImports({
                ...zodImports,
                patterns: [...zodImports.patterns, pageImports]
            })
        }
    },
    // A suppression must carry its reason, and a blanket disable that names no rule is banned.
    {
        plugins: { '@eslint-community/eslint-comments': eslintComments },
        rules: {
            '@eslint-community/eslint-comments/require-description': 'error',
            '@eslint-community/eslint-comments/no-unlimited-disable': 'error'
        }
    },
    // These render when i18next may have failed to initialise, so `t()` is unavailable and the copy is
    // fixed English.
    {
        files: ['src/shared/ui/I18nInitErrorFallback.tsx', 'src/shared/ui/RouteErrorBoundary.tsx'],
        rules: { 'i18next/no-literal-string': 'off' }
    },
    // Declaration-only registries: the one place literals live.
    {
        files: ['**/constants.ts', 'src/shared/paths.ts'],
        rules: { '@typescript-eslint/no-magic-numbers': 'off' }
    },
    // No raw hex colours in UI code: use the design tokens in `src/index.css`. Tests are exempt below.
    {
        files: ['src/app/**/*.{ts,tsx}', 'src/pages/**/*.{ts,tsx}', 'src/shared/ui/**/*.{ts,tsx}'],
        rules: {
            'no-restricted-syntax': [
                'error',
                {
                    selector: `Literal[value=/${hex}/]`,
                    message: 'No raw hex colors in components; use a design token.'
                },
                {
                    selector: `TemplateElement[value.raw=/${hex}/]`,
                    message: 'No raw hex colors in components; use a design token.'
                }
            ]
        }
    },
    // Tailwind class hygiene (v4, theme read from `src/index.css`): ordering and shorthand autofix;
    // a contradiction is a hard error.
    {
        files: ['**/*.tsx'],
        plugins: { tailwindcss: tailwind },
        settings: { tailwindcss: { cssConfigPath: TAILWIND_ENTRY } },
        rules: {
            'tailwindcss/no-contradicting-classname': 'error',
            'tailwindcss/classnames-order': 'error',
            'tailwindcss/enforces-shorthand': 'error',
            'tailwindcss/no-unnecessary-arbitrary-value': 'error'
        }
    },
    // A rename of a utility can be an accessibility change (`outline-none` became `outline-hidden`) and
    // the build says nothing; this rule is the one thing that sees it. `no-unknown-classes` stays off:
    // it would flag the first hand-written CSS class a fork adds.
    {
        files: ['**/*.tsx'],
        plugins: { 'better-tailwindcss': betterTailwindcss },
        settings: { 'better-tailwindcss': { entryPoint: TAILWIND_ENTRY } },
        rules: {
            'better-tailwindcss/no-deprecated-classes': 'error',
            'better-tailwindcss/enforce-canonical-classes': 'error'
        }
    },
    // shadcn/ui generates function declarations without return annotations: don't fight the generator.
    {
        files: ['src/shared/ui/button.tsx', 'src/shared/ui/input.tsx'],
        rules: {
            'func-style': 'off',
            '@typescript-eslint/explicit-function-return-type': 'off'
        }
    },
    // The route table exports data next to the lazy pages it names; fast refresh does not apply to it.
    {
        files: ['src/app/router.tsx'],
        rules: { 'react-refresh/only-export-components': 'off' }
    },
    // `queryOptions()` infers its key and function types; spelling out its return type is noise.
    {
        files: ['src/shared/api/*.ts'],
        rules: { '@typescript-eslint/explicit-function-return-type': 'off' }
    },
    // Vite plugins load before Vite resolves `@/`, so they import `../src/**` explicitly.
    {
        files: ['vite-plugins/**/*.ts'],
        rules: { 'no-restricted-imports': noRestrictedImports() }
    },
    {
        files: ['**/*.test.{ts,tsx}', 'src/test/**/*.{ts,tsx}'],
        rules: {
            '@typescript-eslint/explicit-function-return-type': 'off',
            '@typescript-eslint/no-empty-function': 'off',
            // Fixture values are the point of a test; naming them adds indirection.
            '@typescript-eslint/no-magic-numbers': 'off',
            'i18next/no-literal-string': 'off',
            '@typescript-eslint/no-non-null-assertion': 'off',
            '@typescript-eslint/no-explicit-any': 'off',
            '@typescript-eslint/no-unsafe-call': 'off',
            '@typescript-eslint/no-unsafe-member-access': 'off',
            '@typescript-eslint/no-unsafe-assignment': 'off',
            'no-restricted-syntax': 'off'
        }
    },
    // Playwright: `tsc -b` type-checks these in their own project (`tsconfig.e2e.json`) while ESLint
    // reads them without type information, so the type-aware rules are off for them.
    {
        ...tseslint.configs.disableTypeChecked,
        files: ['e2e/**/*.ts', 'playwright.config.ts'],
        languageOptions: {
            ...tseslint.configs.disableTypeChecked.languageOptions,
            globals: { ...globals.node }
        },
        rules: {
            ...tseslint.configs.disableTypeChecked.rules,
            '@typescript-eslint/explicit-function-return-type': 'off',
            '@typescript-eslint/no-magic-numbers': 'off',
            'i18next/no-literal-string': 'off',
            'import-x/no-cycle': 'off',
            'import-x/order': 'off',
            'func-style': 'off',
            // `@/` means `src/`, so a spec reaching `e2e/support/` or `vite-plugins/` goes up a folder.
            'no-restricted-imports': noRestrictedImports(),
            'prettier/prettier': ['error', { trailingComma: 'none' }]
        }
    },
    // Complexity ratchet: sits above the measured ceiling, so only new drift trips it. When one fires,
    // split the function; raising a number needs a fresh measurement. Tests are exempt: a describe block
    // is one long function by design.
    {
        files: ['src/**/*.{ts,tsx}'],
        ignores: ['**/*.test.*', 'src/test/**'],
        rules: {
            complexity: ['error', 10],
            'max-depth': ['error', 3],
            'max-params': ['error', 4],
            'max-lines': ['error', { max: 500, skipBlankLines: true, skipComments: true }]
        }
    },
    // REQUIRED for ESLint 10: with `version: 'detect'` eslint-plugin-react calls `context.getFilename()`,
    // which ESLint 10 removed, and every react rule that needs the version throws at load. No `files` key,
    // so a shared config that sets 'detect' for its own patterns cannot undo it. Keep it in step with the
    // installed `react` minor.
    { settings: { react: { version: '19.3' } } }
]);
