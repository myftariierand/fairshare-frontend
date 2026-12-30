import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { format } from 'date-fns'

import { useGetActivitiesInfiniteQuery } from '@/app/services/activity'

import { AcitivityLog, ActivityAction } from '@/types/acitivity'

import {
    User,
    Dot,
    UserLock,
    UserCog,
    Users,
    GitPullRequestArrow,
    GitPullRequestClosed,
    GitPullRequest,
    UserSearch,
    GitPullRequestDraft,
    UserPlus,
    ReceiptText,
    Handshake,
    UserMinus,
    Loader
} from 'lucide-react'
import { Button } from '@/components/ui/button'

export const Route = createFileRoute('/_auth/activity')({
    component: RouteComponent
})

type Kind = 'expense' | 'payment' | 'group' | 'account'

const FILTERS: { value: 'all' | Kind; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'expense', label: 'Expenses' },
    { value: 'payment', label: 'Payments' },
    { value: 'group', label: 'Groups & friends' },
    { value: 'account', label: 'Account' }
]

// Which filter each activity falls under, as in the app
const kindOf = (action: ActivityAction): Kind => {
    switch (action) {
        case ActivityAction.USER_REGISTERED:
        case ActivityAction.USER_CHANGED_PASSWORD:
        case ActivityAction.USER_UPDATED_PROFILE:
            return 'account'
        case ActivityAction.TRANSACTION_CREATED:
        case ActivityAction.TRANSACTION_UPDATED:
        case ActivityAction.TRANSACTION_DELETED:
            return 'expense'
        case ActivityAction.TRANSACTION_SETTLED:
            return 'payment'
        default:
            return 'group'
    }
}

function RouteComponent() {
    const { data, hasNextPage, fetchNextPage, isFetchingNextPage } =
        useGetActivitiesInfiniteQuery()
    const { user } = Route.useRouteContext()
    const [filter, setFilter] = useState<'all' | Kind>('all')

    const items = data?.pages.flatMap(page => page.data)

    const logs = items
        ?.filter(item => filter === 'all' || kindOf(item.action) === filter)
        .reduce(
            (acc, item) => {
                const date = new Date(item.createdAt)
                const key = date.toLocaleString('default', {
                    month: 'long',
                    year: 'numeric'
                })

                if (!acc[key]) {
                    acc[key] = []
                }

                acc[key].push(item)
                return acc
            },
            {} as Record<string, AcitivityLog[]>
        )

    // The logged-in user reads as "You"
    const who = (u?: { id: string; name: string } | null) =>
        u?.id === user.id ? 'You' : u?.name

    // Who settled with whom, with the logged-in user first as "You"
    const settledPair = (activity: AcitivityLog) => {
        const payer = activity.user
        const payee = activity.targetUser
        if (payee?.id === user.id) return ['You', payer?.name]
        if (payer?.id === user.id) return ['You', payee?.name]
        return [payer?.name, payee?.name]
    }

    const getLogConfig = (activity: AcitivityLog) => {
        const group = activity.snapshot?.group
        const transaction = activity.snapshot?.transaction

        switch (activity.action) {
            case ActivityAction.USER_REGISTERED:
                return { icon: <User />, label: 'You registered to FairShare' }
            case ActivityAction.USER_CHANGED_PASSWORD:
                return {
                    icon: <UserLock />,
                    label: 'You changed your password'
                }
            case ActivityAction.USER_UPDATED_PROFILE:
                return {
                    icon: <UserCog />,
                    label: 'You update your profile'
                }
            case ActivityAction.GROUP_CREATED:
                return {
                    icon: <Users />,
                    label: (
                        <>
                            <span>You created</span> {group?.name}
                        </>
                    )
                }
            case ActivityAction.FRIENDSHIP_REQUEST_SENT:
                if (user.id === activity.user.id) {
                    return {
                        icon: <GitPullRequestArrow />,
                        label: (
                            <>
                                <span>You sent a friend request to </span>
                                {activity.targetUser?.name}
                            </>
                        )
                    }
                } else {
                    return {
                        icon: <GitPullRequestArrow />,
                        label: (
                            <>
                                <span>You received a friend request from </span>
                                {activity.user?.name}
                            </>
                        )
                    }
                }
            case ActivityAction.FRIENDSHIP_REQUEST_CANCELLED:
                return {
                    icon: <GitPullRequestClosed />,
                    label: (
                        <>
                            <span>You cancelled friend request to </span>
                            {activity.user?.name}
                        </>
                    )
                }
            case ActivityAction.FRIENDSHIP_REQUEST_REJECTED:
                return {
                    icon: <GitPullRequestDraft />,
                    label: (
                        <>
                            <span>You rejected friend request from</span>
                            {activity.targetUser?.name}
                        </>
                    )
                }
            case ActivityAction.FRIENDSHIP_REQUEST_ACCEPTED:
                return {
                    icon: <GitPullRequest />,
                    label: (
                        <>
                            {activity.user?.name}
                            <span> accepted your friend request</span>
                        </>
                    )
                }
            case ActivityAction.FRIENDSHIP_REMOVED:
                return {
                    icon: <GitPullRequest />,
                    label: (
                        <>
                            <span>You removed </span>
                            {activity.user?.name}
                            <span> from your friends</span>
                        </>
                    )
                }
            case ActivityAction.GROUP_INVITATION_SENT:
                return {
                    icon: <UserSearch />,
                    label: (
                        <>
                            {who(activity.user)}
                            <span> invited </span>
                            {who(activity.targetUser)}
                            <span> to join </span>
                            {group?.name}
                        </>
                    )
                }
            case ActivityAction.GROUP_INVITATION_REJECTED:
                return {
                    icon: <UserSearch />,
                    label: (
                        <>
                            {who(activity.user)}
                            <span> rejected invitation to join </span>
                            {group?.name}
                        </>
                    )
                }
            case ActivityAction.GROUP_INVITATION_ACCEPTED:
                return {
                    icon: <UserPlus />,
                    label: (
                        <>
                            {who(activity.user)}
                            <span> accepted invitation to join </span>
                            {group?.name}
                        </>
                    )
                }
            case ActivityAction.GROUP_UPDATED:
                return {
                    icon: <Users />,
                    label: (
                        <>
                            {who(activity.user)}
                            <span> updated </span>
                            {group?.name}
                        </>
                    )
                }
            case ActivityAction.GROUP_MEMBER_REMOVED:
                return {
                    icon: <UserMinus />,
                    label: (
                        <>
                            {who(activity.targetUser)}
                            <span>
                                {activity.targetUser?.id === user.id
                                    ? ' have been removed from '
                                    : ' has been removed from '}
                            </span>
                            {group?.name}
                        </>
                    )
                }
            case ActivityAction.GROUP_MEMBER_JOINED:
                return {
                    icon: <UserPlus />,
                    label: (
                        <>
                            {who(activity.user)}
                            <span> joined </span>
                            {group?.name}
                        </>
                    )
                }
            case ActivityAction.GROUP_MEMBER_LEFT:
                return {
                    icon: <UserMinus />,
                    label: (
                        <>
                            {who(activity.user)}
                            <span> left </span>
                            {group?.name}
                        </>
                    )
                }
            case ActivityAction.GROUP_DELETED:
                return {
                    icon: <Users />,
                    label: (
                        <>
                            {group?.name}
                            <span> has been deleted</span>
                        </>
                    )
                }
            case ActivityAction.TRANSACTION_CREATED:
                return {
                    icon: <ReceiptText />,
                    label: (
                        <>
                            {who(activity.user)}
                            <span> added </span>
                            {transaction?.description}
                            <span> to </span>
                            {group?.name}
                        </>
                    )
                }
            case ActivityAction.TRANSACTION_UPDATED:
                return {
                    icon: <ReceiptText />,
                    label: (
                        <>
                            {who(activity.user)}
                            <span> update </span>
                            {transaction?.description}
                            <span> in </span>
                            {group?.name}
                        </>
                    )
                }
            case ActivityAction.TRANSACTION_DELETED:
                return {
                    icon: <ReceiptText />,
                    label: (
                        <>
                            {who(activity.user)}
                            <span> deleted </span>
                            {transaction?.description}
                            <span> from </span>
                            {group?.name}
                        </>
                    )
                }
            case ActivityAction.TRANSACTION_SETTLED:
                return {
                    icon: <Handshake />,
                    label: (
                        <>
                            {settledPair(activity)[0]} <span>and</span>{' '}
                            {settledPair(activity)[1]}
                            <span> are settled in </span>
                            {group?.name}
                        </>
                    )
                }

            default:
                break
        }
    }

    return (
        <div className='mx-2'>
            <div className='sticky top-0 bg-background h-14 flex items-center'>
                <h1 className='font-bold text-xl'>Activity Logs</h1>
            </div>
            <div
                role='tablist'
                className='flex gap-2 overflow-x-auto pb-2 -mx-2 px-2 [scrollbar-width:none]'
            >
                {FILTERS.map(f => (
                    <Button
                        key={f.value}
                        role='tab'
                        aria-selected={filter === f.value}
                        size='sm'
                        variant={filter === f.value ? 'default' : 'outline'}
                        className='rounded-full shrink-0'
                        onClick={() => setFilter(f.value)}
                    >
                        {f.label}
                    </Button>
                ))}
            </div>
            {data && logs && Object.keys(logs).length === 0 && (
                <div className='py-16 text-center'>
                    <p className='font-semibold'>
                        {filter === 'all' ? 'No activity yet' : 'Nothing here'}
                    </p>
                    <p className='text-sm text-muted-foreground mt-1'>
                        {filter === 'all'
                            ? 'Expenses, payments and group changes will show up here.'
                            : hasNextPage
                              ? 'Nothing in what has loaded so far. Load more to look further back.'
                              : 'No activity of this type yet.'}
                    </p>
                </div>
            )}
            <div className='gap-2 font-semibold'>
                {logs &&
                    Object.keys(logs).map(key => {
                        const activities = logs[key]

                        return (
                            <div key={key}>
                                <h2 className='py-4 sticky top-14 bg-background'>
                                    {key}
                                </h2>
                                <ul className='space-y-6'>
                                    {activities.map(activity => {
                                        const config = getLogConfig(activity)

                                        return (
                                            <li
                                                key={activity.id}
                                                className='flex items-center gap-4'
                                            >
                                                <div>{config?.icon}</div>
                                                <div className='[&>span]:text-muted-foreground'>
                                                    {config?.label}
                                                    <div className='flex items-center text-muted-foreground text-sm'>
                                                        {format(
                                                            activity.createdAt,
                                                            'dd MMM yyyy'
                                                        )}
                                                        <Dot />
                                                        {format(
                                                            activity.createdAt,
                                                            'HH:mm'
                                                        )}
                                                    </div>
                                                </div>
                                            </li>
                                        )
                                    })}
                                </ul>
                            </div>
                        )
                    })}
            </div>
            {hasNextPage && (
                <div className='flex justify-center py-6'>
                    <Button
                        variant='outline'
                        onClick={() => fetchNextPage()}
                        disabled={isFetchingNextPage}
                    >
                        {isFetchingNextPage ? (
                            <Loader className='animate-spin' />
                        ) : (
                            'Load more'
                        )}
                    </Button>
                </div>
            )}
        </div>
    )
}
