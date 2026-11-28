import { defineConfig, devices } from '@playwright/test';

import { isCrossBrowserEnabled, LAYOUT_SPEC_PATTERN } from './e2e/support/cross-browser';

/** GitHub Actions sets CI. PLAYWRIGHT_USE_PREVIEW=1 matches post-build `vite preview` (e.g. ci:local after `npm run build`). */
const usePreview = Boolean(process.env.CI) || process.env.PLAYWRIGHT_USE_PREVIEW === '1';
const crossBrowser = isCrossBrowserEnabled(process.env);
/*
 * PORT lets a lane MOVE off a busy port instead of fighting for it: several agent lanes share one
 * machine, and scripts/run-on-free-port.mjs picks the next free port and exports PORT plus a
 * matching PLAYWRIGHT_BASE_URL. Vite reads neither, so the port has to reach the webServer command
 * below as an argument — otherwise the server binds its default while Playwright talks to the free
 * one, and the run measures nothing while looking healthy. Defaults are the previous literals.
 */
const port = Number(process.env.PORT ?? (usePreview ? 4173 : 3000));
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://127.0.0.1:${port}`;

export default defineConfig({
    testDir: 'e2e',
    // Own output folder: Playwright writes `.last-run.json` into `outputDir`, and this config and
    // `playwright.dev.config.ts` both run inside the same push chain. A shared default folder lets
    // the second suite overwrite the first's last-failed record, so `--last-failed` would then
    // select the wrong tests, or none.
    outputDir: 'test-results/e2e',
    /*
     * `dev/**` belongs to `playwright.dev.config.ts` and needs the DEV server. Collecting it here runs
     * it against `vite preview`, where the dev-only fixture route 404s — and a spec that finds no
     * fixture is a spec that measures nothing while still reporting a pass.
     *
     * `**\/*.test.{ts,tsx}` is a pure Vitest sibling of a support module, not a browser spec.
     */
    testIgnore: ['dev/**', '**/*.test.{ts,tsx}'],
    fullyParallel: true,
    forbidOnly: usePreview,
    // Retries belong to the remote runner only: a retry on the local gate turns a
    // flake into a green line, and the flake survives to bite elsewhere.
    retries: process.env.CI ? 2 : 0,
    // A retry keeps a flake from blocking a merge but must not hide it: in CI a test that fails and then
    // passes on retry still fails the run, so it is fixed or quarantined rather than passing quietly.
    failOnFlakyTests: Boolean(process.env.CI),
    // Runner sizing is CI's concern, not preview's: a two-core runner pins one
    // worker; the local gate runs at the machine's core-count default.
    ...(process.env.CI ? { workers: 1 } : {}),
    // A red run must not cost a green run's wall clock: without a cap, every failure waits out its
    // own timeout, and CI's retries pay for each failure three times over. 10 is the measured
    // value — see DECISIONS.md "Playwright `maxFailures: 10`" for the numbers. The desk run
    // against the dev server (`usePreview` false) stays uncapped — it is not what a push or CI
    // pays for.
    maxFailures: usePreview ? 10 : undefined,
    reporter: [['html', { open: 'never' }], ['list']],
    timeout: 60_000,
    expect: {
        timeout: 15_000
    },
    use: {
        baseURL,
        // `page.route` cannot see a request a service worker answers (MSW's does in dev).
        serviceWorkers: 'block',
        trace: 'on-first-retry',
        screenshot: 'only-on-failure',
        video: usePreview ? 'retain-on-failure' : 'off'
    },
    projects: [
        { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
        // Opt-in engines, scoped to the geometry specs. See `e2e/support/cross-browser.ts` for why
        // they are not in the default run and what actually differs between engines.
        ...(crossBrowser
            ? [
                  {
                      name: 'firefox',
                      use: {
                          ...devices['Desktop Firefox'],
                          /*
                           * Firefox swaps the content process on a navigation into a page served with
                           * `Cross-Origin-Opener-Policy: same-origin`, and Playwright's Firefox driver
                           * intermittently loses that navigation under load: `page.goto` never resolves
                           * although every request finished. The header stays SENT (Chromium and WebKit
                           * enforce it, and the smoke spec asserts it); only this test browser stops
                           * swapping processes. DECISIONS.md (Cross-engine coverage) has the numbers.
                           */
                          launchOptions: {
                              firefoxUserPrefs: {
                                  'browser.tabs.remote.useCrossOriginOpenerPolicy': false
                              }
                          }
                      },
                      testMatch: LAYOUT_SPEC_PATTERN
                  },
                  {
                      name: 'webkit',
                      use: { ...devices['Desktop Safari'] },
                      testMatch: LAYOUT_SPEC_PATTERN
                  }
              ]
            : [])
    ],
    webServer: usePreview
        ? {
              command: `npm run preview -- --host 127.0.0.1 --port ${String(port)} --strictPort`,
              url: baseURL,
              /**
               * Always fresh: the gate must measure the dist the run just built. Attaching to a
               * preview left over from another branch measures the wrong tree while reporting green.
               */
              reuseExistingServer: false,
              timeout: 120_000,
              stdout: 'pipe',
              stderr: 'pipe'
          }
        : {
              command: `npm run dev -- --host 127.0.0.1 --port ${String(port)} --strictPort`,
              // MSW cannot start under blocked service workers: off, so no failed start is logged.
              env: { VITE_ENABLE_MSW: 'false' },
              url: baseURL,
              reuseExistingServer: true,
              timeout: 120_000,
              stdout: 'pipe',
              stderr: 'pipe'
          }
});
