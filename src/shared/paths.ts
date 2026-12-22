// Every route path in one place; `app/router.tsx` and the links read these.
export const RoutesPath = {
    Root: '/',
    Login: '/login',
    Profile: '/profile',
    NotFound: '*'
} as const;
