import type { Metric } from 'web-vitals';

import { logger } from '@/shared/lib/logger';

export type WebVitalsReporter = (metric: Metric) => void;

// Replace with your analytics call; in development the metrics go to the console.
const defaultReporter: WebVitalsReporter = (metric) => {
    if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console -- dev-only stand-in for a real analytics call
        console.log(`[vitals] ${metric.name}`, metric);
    }
};

// Loaded after first render so web-vitals stays off the critical path.
export const reportWebVitals = (reporter: WebVitalsReporter = defaultReporter): void => {
    void import('web-vitals')
        .then(({ onLCP, onCLS, onINP, onFCP, onTTFB }) => {
            for (const subscribe of [onLCP, onCLS, onINP, onFCP, onTTFB]) subscribe(reporter);
        })
        .catch((error: unknown) => {
            logger.warn('[vitals] failed to load or run web-vitals', {
                reason: error instanceof Error ? error.message : String(error)
            });
        });
};
