import { QueryClient } from '@tanstack/react-query';

import type { ApiError } from '@/shared/api/client';

const MINUTE_MS = 60 * 1000;
const STALE_MINUTES = 5;
const GC_MINUTES = 30;
const MAX_RETRIES = 2;

// A client error will not resolve on retry; a server error might. 500 is the floor of the 5xx class.
const HTTP_SERVER_ERROR_FLOOR = 500;

const shouldRetry = (failureCount: number, error: unknown): boolean => {
    const { status } = error as Partial<ApiError>;
    if (typeof status === 'number' && status < HTTP_SERVER_ERROR_FLOOR) return false;
    return failureCount < MAX_RETRIES;
};

export const createQueryClient = (options?: { retry?: number | false }): QueryClient =>
    new QueryClient({
        defaultOptions: {
            queries: {
                staleTime: STALE_MINUTES * MINUTE_MS,
                gcTime: GC_MINUTES * MINUTE_MS,
                retry: options?.retry ?? shouldRetry
            },
            mutations: { retry: 0 }
        }
    });

export const queryClient = createQueryClient();
