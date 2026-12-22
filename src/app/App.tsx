import { Suspense, useRef, type FunctionComponent } from 'react';
import { Outlet, ScrollRestoration } from 'react-router';

import { Footer } from '@/app/Footer';
import { Header } from '@/app/Header';
import { useRouteFocus } from '@/shared/lib/useRouteFocus';
import { SkipLink } from '@/shared/ui/SkipLink';

// Fallback for lazy pages: no full-page height, so the first navigation cannot flash a scrollbar.
const RouteSkeleton: FunctionComponent = () => (
    <div className="w-full py-4" aria-hidden="true">
        <div className="mx-auto h-9 w-full max-w-md rounded-md bg-muted motion-safe:animate-pulse" />
        <div className="mx-auto mt-4 min-h-[40vh] w-full max-w-lg rounded-lg bg-muted/70 motion-safe:animate-pulse" />
        <div className="mx-auto mt-6 h-4 w-full max-w-40 rounded-sm bg-muted/80 motion-safe:animate-pulse" />
    </div>
);

// The shell every route renders in. The single Suspense catches every lazy page; a page error is caught
// by the pathless route in `router.tsx`, so the header and footer stay.
export const App: FunctionComponent = () => {
    const mainRef = useRef<HTMLElement>(null);
    useRouteFocus(mainRef);

    return (
        <>
            <SkipLink />
            <ScrollRestoration getKey={(location) => location.pathname} />
            <div className="flex min-h-screen flex-col">
                <Header />
                <main
                    ref={mainRef}
                    id="main"
                    tabIndex={-1}
                    className="container mx-auto flex min-h-0 w-full flex-1 items-center justify-center px-4 py-12"
                >
                    <Suspense fallback={<RouteSkeleton />}>
                        <Outlet />
                    </Suspense>
                </main>
                <Footer />
            </div>
        </>
    );
};
