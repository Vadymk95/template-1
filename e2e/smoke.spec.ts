import { buildSecurityHeaders } from '../vite-plugins/security-headers';

import { expectNoSevereA11yViolations } from './support/a11y';
import { expect, test } from './support/test';

const ROUTES = ['/', '/login', '/e2e-unknown-route-xyz'] as const;

for (const path of ROUTES) {
    test(`${path} shows its heading, passes axe and loads cleanly`, async ({ page }) => {
        const pageErrors: string[] = [];
        page.on('pageerror', (error) => pageErrors.push(error.message));

        await page.goto(path);
        await expect(page.getByRole('main')).toBeVisible();
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expectNoSevereA11yViolations(page);

        // WCAG 2.4.2: the tab title names the page, so two pages never share one.
        const heading = await page.getByRole('heading', { level: 1 }).innerText();
        await expect.poll(() => page.title()).toContain(heading);

        // A stylesheet pulled into a JS chunk is fetched through `<script src>` and refused under nosniff.
        const scripts = await page.evaluate(() => Array.from(document.scripts, (s) => s.src));
        expect(
            scripts.filter((src) => new URL(src, page.url()).pathname.endsWith('.css')),
            'stylesheet loaded as a script'
        ).toEqual([]);

        // A hint to another origin tells that host the visitor is here, before anything asked for it.
        const hints = await page.evaluate(() =>
            Array.from(
                document.querySelectorAll<HTMLLinkElement>(
                    'link[rel~="preconnect" i], link[rel~="dns-prefetch" i]'
                ),
                (link) => link.href
            )
        );
        const { origin } = new URL(page.url());
        expect(
            hints.filter((href) => new URL(href).origin !== origin),
            'resource hint to another origin'
        ).toEqual([]);

        expect(pageErrors).toEqual([]);
    });
}

test('production preview sends the default security headers', async ({ page }) => {
    const response = await page.goto('/');
    const sent = response?.headers() ?? {};

    // Without this the CSP guard in `./support/test.ts` could stay green with no policy at all.
    for (const name of Object.keys(buildSecurityHeaders())) {
        expect(sent[name.toLowerCase()], name).toBeTruthy();
    }
});

test('a lazy page whose chunk is gone loads after one reload', async ({ page }) => {
    // The old tab of a deploy asks for a chunk hash the host no longer has: the first request fails.
    let failed = false;
    await page.route('**/assets/LoginPage-*.js', (route) => {
        if (failed) return route.continue();
        failed = true;
        return route.abort();
    });

    await page.goto('/');
    await page.getByRole('link', { name: 'Sign in' }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
    expect(failed).toBe(true);
});
