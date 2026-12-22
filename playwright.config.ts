import { defineConfig, devices } from '@playwright/test';

// PORT moves the run off a busy port; Vite reads neither PORT nor a base URL, so the port is also passed
// to the preview command below.
const port = Number(process.env.PORT ?? 4173);
const baseURL = `http://127.0.0.1:${String(port)}`;

// Browser tests always run against `vite preview` of the last build, in Chromium: that is the app as
// shipped, with its real CSP and security headers.
export default defineConfig({
    testDir: 'e2e',
    outputDir: 'test-results/e2e',
    fullyParallel: true,
    forbidOnly: true,
    // A retry turns a flake into a green line: fix the test instead.
    retries: 0,
    workers: 2,
    // A red run must not wait out every failure's timeout.
    maxFailures: 10,
    reporter: [['html', { open: 'never' }], ['list']],
    timeout: 60_000,
    expect: { timeout: 15_000 },
    use: {
        baseURL,
        // `page.route` cannot see a request a service worker answers.
        serviceWorkers: 'block',
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure'
    },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
    webServer: {
        command: `npm run preview -- --host 127.0.0.1 --port ${String(port)} --strictPort`,
        url: baseURL,
        // Always fresh: measure the dist the run just built, never a preview left over from another branch.
        reuseExistingServer: false,
        timeout: 120_000,
        stdout: 'pipe',
        stderr: 'pipe'
    }
});
