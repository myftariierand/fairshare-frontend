import { useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'

import { useSettleUpMutation } from '@/app/services/transaction'

import { convertAmount, getErrorMessage, formatAmount } from '@/lib/utils'

import { Route as GroupLayout } from '@/routes/_auth/g/$group'

import type { Settelment } from '@/types/group'

import { Loader, Inbox } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger
} from '@/components/ui/alert-dialog'

const DebtsList = () => {
    const router = useRouter()
    const group = GroupLayout.useLoaderData()
    const context = GroupLayout.useRouteContext()

    const [settleUp, settleUpMutation] = useSettleUpMutation()

    // The group's settle-up currency, if it has one: debts are shown and can be paid in it too
    const settle =
        group.settleCurrency && group.settleRate
            ? { currency: group.settleCurrency, rate: group.settleRate }
            : null
    const inSettleCurrency = (amount: number) =>
        settle ? convertAmount(amount, settle.rate, settle.currency) : 0

    const handleSettleUp = async (
        debt: Settelment,
        paidInSettleCurrency = false
    ) => {
        try {
            await settleUp({
                groupId: group.id,
                // Always the debt in the group currency, so it clears exactly
                amount: debt.amount,
                description: `${debt.to.name.split(' ')[0]} and ${debt.from.name.split(' ')[0]} have settled up!`,
                paidBy: debt.from.id,
                paidIn: paidInSettleCurrency && settle ? settle : undefined
            }).unwrap()
            router.invalidate()
        } catch (error) {
            toast.error(getErrorMessage(error))
        }
    }

    return (
        <ul>
            {!group.settlements.length ? (
                <div className='grid place-items-center mt-12 text-muted-foreground space-y-2'>
                    <Inbox />
                    <span className='text-sm font-medium'>No Debts</span>
                </div>
            ) : (
                group.settlements.map(debt => (
                    <li
                        key={debt.from.name + debt.to.name}
                        className='text-sm border-b p-2 flex items-center justify-between'
                    >
                        <div>
                            {debt.from.name.split(' ')[0]}
                            &nbsp;
                            <span className='text-muted-foreground'>owes</span>
                            &nbsp;
                            {formatAmount(debt.amount, group.currency)}
                            {settle && (
                                <span className='text-muted-foreground font-mono text-xs'>
                                    &nbsp;(≈{' '}
                                    {formatAmount(
                                        inSettleCurrency(debt.amount),
                                        settle.currency
                                    )}
                                    )
                                </span>
                            )}
                            &nbsp;
                            <span className='text-muted-foreground'>to</span>
                            &nbsp;
                            {debt.to.name.split(' ')[0]}
                        </div>
                        {context.user.id === debt.to.id && (
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button size={'sm'} variant={'secondary'}>
                                        Settle Up
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>
                                            Are you sure?
                                        </AlertDialogTitle>
                                        <AlertDialogDescription>
                                            This will settle the debt between
                                            you and {debt.from.name}
                                            {settle
                                                ? ` of ${formatAmount(debt.amount, group.currency)}. At 1 ${group.currency} = ${settle.rate} ${settle.currency}, that's ${formatAmount(inSettleCurrency(debt.amount), settle.currency)}. Which did they pay?`
                                                : '.'}
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    {/* Two actions can sit side by side here, so one gap spaces every button */}
                                    <AlertDialogFooter className='gap-2 sm:space-x-0'>
                                        <AlertDialogCancel className='mt-0'>
                                            Cancel
                                        </AlertDialogCancel>
                                        {settle ? (
                                            <>
                                                <AlertDialogAction
                                                    disabled={
                                                        settleUpMutation.isLoading
                                                    }
                                                    onClick={() =>
                                                        handleSettleUp(debt)
                                                    }
                                                >
                                                    Paid{' '}
                                                    {formatAmount(
                                                        debt.amount,
                                                        group.currency
                                                    )}
                                                </AlertDialogAction>
                                                <AlertDialogAction
                                                    disabled={
                                                        settleUpMutation.isLoading
                                                    }
                                                    onClick={() =>
                                                        handleSettleUp(
                                                            debt,
                                                            true
                                                        )
                                                    }
                                                >
                                                    Paid{' '}
                                                    {formatAmount(
                                                        inSettleCurrency(
                                                            debt.amount
                                                        ),
                                                        settle.currency
                                                    )}
                                                </AlertDialogAction>
                                            </>
                                        ) : (
                                            <AlertDialogAction
                                                disabled={
                                                    settleUpMutation.isLoading
                                                }
                                                onClick={() =>
                                                    handleSettleUp(debt)
                                                }
                                            >
                                                {settleUpMutation.isLoading ? (
                                                    <Loader className='animate-spin' />
                                                ) : (
                                                    'Settle Up'
                                                )}
                                            </AlertDialogAction>
                                        )}
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        )}
                    </li>
                ))
            )}
        </ul>
    )
}

export default DebtsList
