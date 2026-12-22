import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

// Sets the tab title (WCAG 2.4.2). The static `<title>` in `index.html` stays first in the head, so a
// `<title>` rendered by React would never show: the document title is set here instead.
export const usePageTitle = (pageTitle: string): void => {
    const { t } = useTranslation('common');
    const appName = t('appName');

    useEffect(() => {
        document.title = `${pageTitle} - ${appName}`;
    }, [pageTitle, appName]);
};
