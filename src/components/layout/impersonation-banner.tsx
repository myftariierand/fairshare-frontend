import { useSelector } from 'react-redux'
import { UserRoundSearch } from 'lucide-react'

import type { RootState } from '@/app/store'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { endImpersonation } from '@/features/auth/impersonation'

export const ImpersonationBanner = () => {
    const name = useSelector((state: RootState) => state.auth.impersonating)

    if (!name) return null

    return (
        <Alert className='flex items-center justify-between rounded-none border-0 border-b p-2 bg-amber-500/15'>
            <div className='flex items-center gap-2'>
                <UserRoundSearch />
                <div>
                    <AlertTitle className='font-semibold'>
                        Viewing as {name}
                    </AlertTitle>
                    <AlertDescription>
                        Everything you do here is done as this user.
                    </AlertDescription>
                </div>
            </div>
            <Button size='sm' variant='outline' onClick={endImpersonation}>
                End
            </Button>
        </Alert>
    )
}
