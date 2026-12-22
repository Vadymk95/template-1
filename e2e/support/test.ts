import { expect, test as base } from '@playwright/test';

const REPORT_FUNCTION = '__reportCspViolation';
const CSP_MESSAGE = /content[- ]security[- ]policy/i;

// Runs in every page before any page script, so it cannot use anything from this module's scope.
const listenForCspViolations = (reportFunction: string): void => {
    document.addEventListener('securitypolicyviolation', (event) => {
        const report = (window as unknown as Record<string, (text: string) => unknown>)[
            reportFunction
        ];
        void report?.(
            `${event.effectiveDirective} blocked ${event.blockedURI || '(inline or eval)'}`
        );
    });
};

/**
 * `test` for every spec: Playwright's, plus an automatic fixture that fails the test on any
 * Content-Security-Policy violation the browser reports. Under `vite preview` the policy is the shipped
 * one, so a change that needs an inline script, a third-party font or a new API origin goes red here
 * instead of in production. Two sources, because the event also fires for a blocked `eval` the page
 * catches and swallows, and the console line covers what an engine logs without an event.
 */
export const test = base.extend<{ cspGuard: undefined }>({
    cspGuard: [
        async ({ context }, use) => {
            const violations: string[] = [];
            context.on('console', (message) => {
                if (message.type() === 'error' && CSP_MESSAGE.test(message.text())) {
                    violations.push(message.text());
                }
            });
            await context.exposeFunction(REPORT_FUNCTION, (text: string) => violations.push(text));
            await context.addInitScript(listenForCspViolations, REPORT_FUNCTION);

            await use(undefined);

            expect(violations, 'Content-Security-Policy violations in the browser').toEqual([]);
        },
        { auto: true }
    ]
});

export { expect };
