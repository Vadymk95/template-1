import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithProviders } from '@/test/test-utils';

import { ErrorBoundary } from './ErrorBoundary';

const Leaky = (): never => {
    const error = new Error('Boom');
    error.stack = 'Error: Boom\n    at secretFrame (internal/path.ts:1:1)';
    throw error;
};

describe('ErrorBoundary', () => {
    // React and the logger both print the caught error; keep the test output clean.
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });
    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllEnvs();
    });

    it('renders the fallback with a way out when a child throws', () => {
        renderWithProviders(
            <ErrorBoundary>
                <Leaky />
            </ErrorBoundary>
        );

        expect(screen.getByRole('heading', { name: /something went wrong/i })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /reload page/i })).toBeInTheDocument();
    });

    it('shows no error message or stack trace in a production build', () => {
        vi.stubEnv('DEV', false);

        const { container } = renderWithProviders(
            <ErrorBoundary>
                <Leaky />
            </ErrorBoundary>
        );

        expect(screen.getByRole('alert')).not.toHaveTextContent(/boom|secretFrame/i);
        expect(container.querySelector('details, pre')).toBeNull();
    });
});
