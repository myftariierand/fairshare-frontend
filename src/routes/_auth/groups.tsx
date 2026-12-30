import { createFileRoute, Link } from '@tanstack/react-router'

import GroupList from '@/components/group/group-list'
import CreateGroupDrawer from '@/components/group/create-group-drawer'
import GroupInvitesDrawer from '@/components/group/group-invites-drawer'
import { ScanQrCode } from 'lucide-react'
import { Button } from '@/components/ui/button'

export const Route = createFileRoute('/_auth/groups')({
    component: RouteComponent
})

function RouteComponent() {
    return (
        <div className='mx-2'>
            <header className='flex items-center py-3 gap-2'>
                <h1 className='font-bold text-xl mr-auto'>Groups</h1>
                <CreateGroupDrawer />
                <Button
                    asChild
                    size={'icon'}
                    variant={'outline'}
                    className='size-8'
                >
                    <Link
                        to='/scan-qr-code'
                        aria-label='Scan a group QR code'
                        title='Scan a group QR code'
                    >
                        <ScanQrCode />
                    </Link>
                </Button>
                <GroupInvitesDrawer />
            </header>
            <GroupList />
        </div>
    )
}
