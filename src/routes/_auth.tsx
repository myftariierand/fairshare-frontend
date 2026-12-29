import { createFileRoute, redirect, Outlet } from '@tanstack/react-router'

import { Navigation } from '@/components/layout/navigation'
import PrefetchHandler from '@/features/utils/PrefetchHandler'
import { ScrollContainerProvider } from '@/components/layout/scroll-container-context'
import { BetaBanner } from '@/components/layout/beta-banner'
import { ImpersonationBanner } from '@/components/layout/impersonation-banner'

export const Route = createFileRoute('/_auth')({
    beforeLoad: ({ context }) => {
        const { user } = context

        if (!user) {
            throw redirect({ to: '/login' })
        }

        if (user && !user.emailVerified) {
            throw redirect({ to: '/verify-email' })
        }
    },
    component: RouteComponent
})

function RouteComponent() {
    return (
        <div className='max-w-md mx-auto h-dvh flex flex-col'>
            <ImpersonationBanner />
            <BetaBanner />
            <ScrollContainerProvider>
                <Outlet />
            </ScrollContainerProvider>
            <Navigation />
            <PrefetchHandler />
        </div>
    )
}
