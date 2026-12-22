import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

// Only serious and critical findings fail; minor and moderate ones are advisory.
const FAILING_IMPACTS: readonly string[] = ['serious', 'critical'];

// WCAG 2.2 target size (24x24 CSS px): axe ships the rule disabled, so it is switched on here.
const RULE_OVERRIDES = { 'target-size': { enabled: true } };

// Call it after the page's own heading is visible: a scan of the Suspense fallback proves nothing.
export const expectNoSevereA11yViolations = async (page: Page): Promise<void> => {
    const { violations } = await new AxeBuilder({ page })
        .options({ rules: RULE_OVERRIDES })
        .analyze();
    const severe = violations
        .filter((violation) => violation.impact && FAILING_IMPACTS.includes(violation.impact))
        .map(({ id, impact, help, nodes }) => ({
            id,
            impact,
            help,
            targets: nodes.map((node) => node.target.join(' '))
        }));
    expect(severe, JSON.stringify(severe, null, 2)).toEqual([]);
};
