import type { Page } from '@playwright/test';

import { expectNoSevereA11yViolations } from './support/a11y';
import { expect, test } from './support/test';

const TOKEN = 'e2e-token';
const REFUSAL = 'That display name is taken';

// The fake server lives here, so the spec reads top to bottom: 401 without the token, and it keeps what
// was saved. It records the origins it was called on to prove the build calls its own origin.
const fakeApi = async (page: Page, { refuseSave = false } = {}): Promise<Set<string>> => {
    const origins = new Set<string>();
    let profile = { displayName: 'Test User', email: 'test@example.com', status: 'active' };

    await page.route('**/api/**', async (route) => {
        const request = route.request();
        const { origin, pathname } = new URL(request.url());
        origins.add(origin);

        if (pathname.endsWith('/auth/login')) {
            return route.fulfill({ json: { username: 'Test User', token: TOKEN } });
        }
        if (pathname.endsWith('/greeting')) return route.fulfill({ json: { greeting: 'Hello' } });
        if (request.headers().authorization !== `Bearer ${TOKEN}`) {
            return route.fulfill({ status: 401, json: { message: 'Sign in first' } });
        }
        if (request.method() === 'PUT') {
            if (refuseSave) return route.fulfill({ status: 422, json: { message: REFUSAL } });
            profile = { ...profile, ...(request.postDataJSON() as typeof profile) };
        }
        return route.fulfill({ json: profile });
    });
    return origins;
};

const signInAndOpenProfile = async (page: Page): Promise<void> => {
    await page.goto('/login');
    await page.getByLabel('Email address').fill('test@example.com');
    await page.getByLabel('Password').fill('password123');
    await page.locator('form').getByRole('button', { name: 'Sign in' }).click();
    await page.getByRole('link', { name: 'Profile' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Your profile' })).toBeVisible();
};

test('a saved profile is still there after a reload', async ({ page }) => {
    const origins = await fakeApi(page);
    await signInAndOpenProfile(page);
    const name = page.getByLabel('Display name');
    await expect(name).toHaveValue('Test User');
    await expectNoSevereA11yViolations(page);

    await name.fill('Renamed User');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Profile saved')).toBeVisible();
    await expect(name).toHaveValue('Renamed User');

    await page.reload();
    await expect(page.getByLabel('Display name')).toHaveValue('Renamed User');
    expect([...origins]).toEqual([new URL(page.url()).origin]);
});

test('a refused save shows the server message and keeps what was typed', async ({ page }) => {
    await fakeApi(page, { refuseSave: true });
    await signInAndOpenProfile(page);

    await page.getByLabel('Display name').fill('taken');
    await page.getByRole('button', { name: 'Save' }).click();

    await expect(page.getByRole('alert').filter({ hasText: REFUSAL })).toBeVisible();
    await expect(page.getByLabel('Display name')).toHaveValue('taken');

    await expectNoSevereA11yViolations(page);
    // Reduced motion: no scan lands in the middle of a colour transition.
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    await expect(page.locator('html')).toHaveClass(/\bdark\b/);
    await expectNoSevereA11yViolations(page);
});
