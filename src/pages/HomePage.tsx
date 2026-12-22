import { useQuery } from '@tanstack/react-query';
import type { FunctionComponent } from 'react';
import { useTranslation } from 'react-i18next';

import { request } from '@/shared/api/client';
import { usePageTitle } from '@/shared/lib/usePageTitle';
import { z } from '@/shared/lib/zod';

const GreetingSchema = z.object({ greeting: z.string() });

// The sample page: a heading and one request with its loading and error states. Replace it whole.
const HomePage: FunctionComponent = () => {
    const { t } = useTranslation(['home', 'common']);
    usePageTitle(t('home:title'));
    const { data, isLoading, isError } = useQuery({
        queryKey: ['greeting'],
        queryFn: ({ signal }) => request('/greeting', GreetingSchema, { signal })
    });

    return (
        <div className="flex flex-col items-center gap-3 text-center">
            <h1 className="text-3xl font-bold tracking-tight">{t('home:title')}</h1>
            {isLoading && (
                <p className="text-muted-foreground" role="status">
                    {t('common:loading')}
                </p>
            )}
            {isError && (
                <p className="text-destructive" role="alert">
                    {t('home:error')}
                </p>
            )}
            {data && (
                <p className="text-muted-foreground" role="status">
                    {data.greeting}
                </p>
            )}
        </div>
    );
};

export default HomePage;
