import type { FunctionComponent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { usePageTitle } from '@/shared/lib/usePageTitle';
import { RoutesPath } from '@/shared/paths';
import { Button } from '@/shared/ui/button';

const NotFoundPage: FunctionComponent = () => {
    const { t } = useTranslation(['errors', 'common']);
    usePageTitle(t('errors:notFound.title'));

    return (
        <section className="flex flex-col items-center gap-4 text-center">
            <h1 className="text-2xl font-bold">{t('errors:notFound.title')}</h1>
            <p className="text-muted-foreground">{t('errors:notFound.description')}</p>
            <Button asChild>
                <Link to={RoutesPath.Root}>{t('common:notFound.goHome')}</Link>
            </Button>
        </section>
    );
};

export default NotFoundPage;
