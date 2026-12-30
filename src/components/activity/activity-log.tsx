import type { ReactNode } from 'react'

import { AcitivityLog, ActivityAction } from '@/types/acitivity'

import {
    User,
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
    UserMinus
} from 'lucide-react'

export type LogConfig = { icon: ReactNode; label: ReactNode }

export type Kind = 'expense' | 'payment' | 'group' | 'account'

export const FILTERS: { value: 'all' | Kind; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'expense', label: 'Expenses' },
    { value: 'payment', label: 'Payments' },
    { value: 'group', label: 'Groups & friends' },
    { value: 'account', label: 'Account' }
]

// Which filter each activity falls under, as in the app
export const kindOf = (action: ActivityAction): Kind => {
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

export const getLogConfig = (
    activity: AcitivityLog,
    currentUserId: string
): LogConfig | undefined => {
    // The logged-in user reads as "You"
    const who = (u?: { id: string; name: string } | null) =>
        u?.id === currentUserId ? 'You' : u?.name

    // Who settled with whom, with the logged-in user first as "You"
    const settledPair = () => {
        const payer = activity.user
        const payee = activity.targetUser
        if (payee?.id === currentUserId) return ['You', payer?.name]
        if (payer?.id === currentUserId) return ['You', payee?.name]
        return [payer?.name, payee?.name]
    }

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
            if (currentUserId === activity.user.id) {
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
                            {activity.targetUser?.id === currentUserId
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
                        {settledPair()[0]} <span>and</span> {settledPair()[1]}
                        <span> are settled in </span>
                        {group?.name}
                    </>
                )
            }

        default:
            break
    }
}
