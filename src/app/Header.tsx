import type { FunctionComponent } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';

import { RoutesPath } from '@/shared/paths';
import { isSignedIn, signOut, useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { LanguageSwitcher } from '@/shared/ui/LanguageSwitcher';
import { ThemeToggle } from '@/shared/ui/ThemeToggle';

// `inline-flex items-center` is what makes `min-h-11` (a 44px touch target) apply to a link.
const LINK = 'inline-flex min-h-11 items-center';
const BRAND_LINK = `${LINK} min-w-0 text-base font-semibold tracking-tight`;
const navLinkClass = ({ isActive }: { isActive: boolean }): string =>
    `${LINK} text-sm transition-colors hover:text-foreground ${
        isActive ? 'font-medium text-foreground' : 'text-muted-foreground'
    }`;

export const Header: FunctionComponent = () => {
    const { t } = useTranslation('common');
    const signedIn = useSession(isSignedIn);
    const username = useSession((state) => state.username);

    return (
        <header className="border-b bg-card">
            {/* `flex-wrap` stops the three groups overflowing the row at a 390px viewport. */}
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
                <NavLink to={RoutesPath.Root} className={BRAND_LINK}>
                    <span className="truncate">{t('appName')}</span>
                </NavLink>

                <nav
                    className="flex min-w-0 flex-wrap items-center gap-4"
                    aria-label={t('navigation.label')}
                >
                    <NavLink to={RoutesPath.Root} end className={navLinkClass}>
                        {t('navigation.home')}
                    </NavLink>
                    <NavLink to={RoutesPath.Profile} className={navLinkClass}>
                        {t('navigation.profile')}
                    </NavLink>
                </nav>

                <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <LanguageSwitcher />
                    <ThemeToggle />
                    {signedIn ? (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={signOut}
                            aria-label={`${t('auth.signOut')}${username ? `: ${username}` : ''}`}
                        >
                            {t('auth.signOut')}
                        </Button>
                    ) : (
                        <Button asChild size="sm">
                            <NavLink to={RoutesPath.Login}>{t('auth.signIn')}</NavLink>
                        </Button>
                    )}
                </div>
            </div>
        </header>
    );
};
