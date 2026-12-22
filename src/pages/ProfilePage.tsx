import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FunctionComponent } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { ApiError } from '@/shared/api/client';
import {
    ProfileFormSchema,
    profileKey,
    profileOptions,
    saveProfile,
    type Profile,
    type ProfileFormValues
} from '@/shared/api/profile';
import { usePageTitle } from '@/shared/lib/usePageTitle';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';

// The sample form: load, edit, save, and keep the user's text when the server refuses. The form is
// built once from the loaded profile, so a refetch (window focus, reconnect) never overwrites typing.
const ProfileForm: FunctionComponent<{ profile: Profile }> = ({ profile }) => {
    const { t } = useTranslation(['profile', 'errors']);
    const queryClient = useQueryClient();
    const [saved, setSaved] = useState(false);
    const {
        register,
        handleSubmit,
        reset,
        setError,
        formState: { errors, isSubmitting }
    } = useForm<ProfileFormValues>({
        resolver: zodResolver(ProfileFormSchema),
        defaultValues: { displayName: profile.displayName, email: profile.email }
    });

    const onSubmit = handleSubmit(async (values) => {
        setSaved(false);
        try {
            const updated = await saveProfile(values);
            queryClient.setQueryData(profileKey, updated);
            reset({ displayName: updated.displayName, email: updated.email });
            setSaved(true);
        } catch (error) {
            setError('root', {
                message: error instanceof ApiError ? error.message : t('errors:api.unknown')
            });
        }
    });

    return (
        <form onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-4" noValidate>
            <p className="text-sm text-muted-foreground">
                {t('profile:status.label')}: {t(`profile:status.${profile.status}`)}
            </p>

            <div className="flex flex-col gap-1.5">
                <label htmlFor="displayName" className="text-sm font-medium">
                    {t('profile:displayName')}
                </label>
                <Input
                    id="displayName"
                    autoComplete="nickname"
                    aria-invalid={!!errors.displayName}
                    aria-describedby={errors.displayName ? 'displayName-error' : undefined}
                    // readOnly keeps focus (disabled drops it); `reset` after the save must not overwrite typing.
                    readOnly={isSubmitting}
                    {...register('displayName')}
                />
                {errors.displayName && (
                    <p id="displayName-error" className="text-sm text-destructive" role="alert">
                        {errors.displayName.message}
                    </p>
                )}
            </div>

            <div className="flex flex-col gap-1.5">
                <label htmlFor="email" className="text-sm font-medium">
                    {t('profile:email')}
                </label>
                <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? 'email-error' : undefined}
                    readOnly={isSubmitting}
                    {...register('email')}
                />
                {errors.email && (
                    <p id="email-error" className="text-sm text-destructive" role="alert">
                        {errors.email.message}
                    </p>
                )}
            </div>

            {errors.root && (
                <p className="text-sm text-destructive" role="alert">
                    {errors.root.message}
                </p>
            )}
            {saved && (
                <p className="text-sm" role="status">
                    {t('profile:saved')}
                </p>
            )}

            <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? t('profile:saving') : t('profile:save')}
            </Button>
        </form>
    );
};

const ProfilePage: FunctionComponent = () => {
    const { t } = useTranslation(['profile', 'common']);
    usePageTitle(t('profile:title'));
    const { data, isLoading, isError } = useQuery(profileOptions());

    return (
        <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
            <h1 className="text-center text-2xl font-bold">{t('profile:title')}</h1>
            {isLoading && (
                <p className="text-center text-muted-foreground" role="status">
                    {t('common:loading')}
                </p>
            )}
            {isError && (
                <p className="text-center text-destructive" role="alert">
                    {t('profile:loadError')}
                </p>
            )}
            {data && <ProfileForm profile={data} />}
        </div>
    );
};

export default ProfilePage;
