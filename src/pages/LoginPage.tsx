import { zodResolver } from '@hookform/resolvers/zod';
import type { FunctionComponent } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';

import { login } from '@/shared/api/auth';
import { ApiError } from '@/shared/api/client';
import { logger } from '@/shared/lib/logger';
import { usePageTitle } from '@/shared/lib/usePageTitle';
import { z } from '@/shared/lib/zod';
import { RoutesPath } from '@/shared/paths';
import { isSignedIn, useSession } from '@/shared/session';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';

const PASSWORD_MIN_LENGTH = 8;
const HTTP_UNAUTHORIZED = 401;

// Messages are English here, like the profile form's; map zod issues to `t()` keys when you add a language.
const loginSchema = z.object({
    email: z.string().min(1, 'Email is required').pipe(z.email('Enter a valid email address')),
    password: z
        .string()
        .min(1, 'Password is required')
        .min(PASSWORD_MIN_LENGTH, `At least ${String(PASSWORD_MIN_LENGTH)} characters`)
});

type LoginFormData = z.infer<typeof loginSchema>;

const LoginPage: FunctionComponent = () => {
    const { t } = useTranslation(['auth', 'errors']);
    usePageTitle(t('auth:login.title'));
    const signedIn = useSession(isSignedIn);
    const signIn = useSession((state) => state.signIn);
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting }
    } = useForm<LoginFormData>({
        resolver: zodResolver(loginSchema),
        defaultValues: { email: '', password: '' }
    });

    const onSubmit = handleSubmit(async (credentials) => {
        try {
            const session = await login(credentials);
            signIn(session.username, session.token);
        } catch (error) {
            logger.warn('Login failed', { error: String(error) });
            const unauthorized = error instanceof ApiError && error.status === HTTP_UNAUTHORIZED;
            setError('root', {
                message: unauthorized
                    ? t('auth:login.error.invalidCredentials')
                    : t('errors:api.unknown')
            });
        }
    });

    if (signedIn) return <Navigate to={RoutesPath.Root} replace />;

    return (
        <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
            <div className="text-center">
                <h1 className="text-2xl font-bold">{t('auth:login.title')}</h1>
                <p className="mt-1 text-sm text-muted-foreground">{t('auth:login.subtitle')}</p>
            </div>

            <form
                onSubmit={(event) => void onSubmit(event)}
                className="flex flex-col gap-4"
                noValidate
            >
                <div className="flex flex-col gap-1.5">
                    <label htmlFor="email" className="text-sm font-medium">
                        {t('auth:login.email')}
                    </label>
                    <Input
                        id="email"
                        type="email"
                        placeholder={t('auth:login.emailPlaceholder')}
                        autoComplete="email"
                        aria-invalid={!!errors.email}
                        aria-describedby={errors.email ? 'email-error' : undefined}
                        {...register('email')}
                    />
                    {errors.email && (
                        <p id="email-error" className="text-sm text-destructive" role="alert">
                            {errors.email.message}
                        </p>
                    )}
                </div>

                <div className="flex flex-col gap-1.5">
                    <label htmlFor="password" className="text-sm font-medium">
                        {t('auth:login.password')}
                    </label>
                    <Input
                        id="password"
                        type="password"
                        placeholder={t('auth:login.passwordPlaceholder')}
                        autoComplete="current-password"
                        aria-invalid={!!errors.password}
                        aria-describedby={errors.password ? 'password-error' : undefined}
                        {...register('password')}
                    />
                    {errors.password && (
                        <p id="password-error" className="text-sm text-destructive" role="alert">
                            {errors.password.message}
                        </p>
                    )}
                </div>

                {errors.root && (
                    <p className="text-sm text-destructive" role="alert">
                        {errors.root.message}
                    </p>
                )}

                <Button type="submit" disabled={isSubmitting} className="w-full">
                    {isSubmitting ? t('auth:login.submitting') : t('auth:login.submit')}
                </Button>
            </form>
        </div>
    );
};

export default LoginPage;
