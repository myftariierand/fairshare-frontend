import { useMemo, useState, type ReactNode } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { formatDistanceToNowStrict } from 'date-fns'

import { useGetActivitiesInfiniteQuery } from '@/app/services/activity'
import { useGetGroupsQuery } from '@/app/services/group'
import { useDrawerSlice } from '@/features/quick-actions/drawerSlice'
import { computeBalances, SETTLED_EPSILON } from '@/lib/balances'
import { computeMonthlyStats, type MonthlyStats } from '@/lib/home-stats'
import { transactionCategories } from '@/lib/get-transaction-icon'
import { cn, formatAmount } from '@/lib/utils'

import { TransactionType } from '@/types/common'
import type { Group } from '@/types/group'
import type { Group as ProfileGroup } from '@/types/user'

import { Lock, Plus, Users } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Image } from '@/components/ui/image'
import { Separator } from '@/components/ui/separator'
import { BalanceSummary } from '@/components/balance-summary'
import { SectionLabel } from '@/components/section-label'
import { getLogConfig } from '@/components/activity/activity-log'
import GroupInvitesDrawer from '@/components/group/group-invites-drawer'

export const Route = createFileRoute('/_auth/')({
    component: RouteComponent
})

function greeting(hour = new Date().getHours()) {
    if (hour < 12) return 'Good morning'
    if (hour < 18) return 'Good afternoon'
    return 'Good evening'
}

const initialsOf = (name: string) =>
    name
        .split(' ')
        .map(part => part[0])
        .join('')
        .slice(0, 2)

const isActive = (group: Group) =>
    group._count.transactions === 0 || group.remainingDebts > 0

// The group you're most likely to want next: the active one with the newest
// expense, or the newest group of all when nothing is open
function pickActiveGroup(groups: Group[], details: ProfileGroup[]) {
    const lastUsed = (group: Group) => {
        const txns = details.find(d => d.id === group.id)?.transactions ?? []
        return Math.max(
            new Date(group.createdAt).getTime(),
            ...txns.map(tx => new Date(tx.createdAt).getTime())
        )
    }
    const byRecent = [...groups].sort((a, b) => lastUsed(b) - lastUsed(a))
    const active = byRecent.find(isActive)
    return { group: active ?? byRecent[0], active: Boolean(active) }
}

function RouteComponent() {
    const { user } = Route.useRouteContext()

    const { data: groups } = useGetGroupsQuery()
    const { data: activities } = useGetActivitiesInfiniteQuery()

    const details = user.groups
    const [statsCurrency, setStatsCurrency] = useState<string>()
    const stats = useMemo(
        () => computeMonthlyStats(user.id, details, new Date(), statsCurrency),
        [user.id, details, statsCurrency]
    )
    const transactions = useMemo(
        () => details.flatMap(group => group.transactions),
        [details]
    )

    const recent = useMemo(
        () =>
            (activities?.pages[0]?.data ?? [])
                .map(item => ({ item, config: getLogConfig(item, user.id) }))
                .filter(entry => entry.config !== undefined)
                .slice(0, 3),
        [activities, user.id]
    )

    const featured = groups?.length ? pickActiveGroup(groups, details) : null
    const isNewUser = groups?.length === 0

    return (
        <div className='mx-2 flex flex-col gap-6 py-4'>
            <header className='flex items-center gap-3'>
                <Avatar className='size-11 border'>
                    <AvatarFallback>{initialsOf(user.name)}</AvatarFallback>
                </Avatar>
                <div className='min-w-0 flex-1'>
                    <p className='text-sm text-muted-foreground'>
                        {isNewUser ? 'Welcome' : greeting()}
                    </p>
                    <h1 className='truncate text-2xl font-bold tracking-tight'>
                        {user.name.split(' ')[0]}
                    </h1>
                </div>
                <GroupInvitesDrawer />
            </header>

            {isNewUser ? (
                <GetStarted />
            ) : (
                <>
                    {featured && (
                        <section className='space-y-2.5'>
                            <div className='flex items-center justify-between'>
                                <SectionLabel>
                                    {featured.active
                                        ? 'Active group'
                                        : 'Latest group'}
                                </SectionLabel>
                                <Link
                                    to='/groups'
                                    className='text-sm font-medium text-primary'
                                >
                                    All groups
                                </Link>
                            </div>
                            <ActiveGroupCard
                                group={featured.group}
                                details={details.find(
                                    d => d.id === featured.group.id
                                )}
                                userId={user.id}
                            />
                        </section>
                    )}

                    <BalanceSummary
                        userId={user.id}
                        transactions={transactions}
                    />

                    {stats && (
                        <MonthStats
                            stats={stats}
                            onCurrencyChange={setStatsCurrency}
                        />
                    )}

                    {recent.length > 0 && (
                        <section>
                            <div className='flex items-center justify-between'>
                                <SectionLabel>Recent activity</SectionLabel>
                                <Link
                                    to='/activity'
                                    className='text-sm font-medium text-primary'
                                >
                                    See all
                                </Link>
                            </div>
                            <ul className='mt-3 space-y-4 font-semibold'>
                                {recent.map(({ item, config }) => (
                                    <li
                                        key={item.id}
                                        className='flex items-center gap-4'
                                    >
                                        <div>{config?.icon}</div>
                                        <div className='[&>span]:text-muted-foreground'>
                                            {config?.label}
                                            <div className='text-sm text-muted-foreground'>
                                                {formatDistanceToNowStrict(
                                                    item.createdAt,
                                                    { addSuffix: true }
                                                )}
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </>
            )}
        </div>
    )
}

function ActiveGroupCard({
    group,
    details,
    userId
}: {
    group: Group
    details?: ProfileGroup
    userId: string
}) {
    const txns = details?.transactions ?? []
    const net = computeBalances(userId, txns).net
    const lastExpense = txns
        .filter(tx => tx.type === TransactionType.expense)
        .reduce<
            (typeof txns)[number] | undefined
        >((latest, tx) => (!latest || new Date(tx.createdAt) > new Date(latest.createdAt) ? tx : latest), undefined)

    const members = `${group._count.members} member${group._count.members === 1 ? '' : 's'}`
    const debts = group.remainingDebts
    const status =
        group._count.transactions === 0
            ? 'No expenses yet'
            : debts > 0
              ? `${debts} open debt${debts === 1 ? '' : 's'}`
              : 'All settled'

    return (
        <Card>
            <CardContent className='space-y-4 p-4'>
                <Link
                    to='/g/$group'
                    params={{ group: group.id }}
                    className='flex items-center gap-3'
                >
                    <Image
                        className='size-10 shrink-0 rounded-lg'
                        src={
                            group.cover
                                ? `c_fill,w_200,h_200,g_auto,f_auto,q_auto/${group.cover}`
                                : undefined
                        }
                        placeholderIcon={<Users size={18} />}
                    />
                    <div className='min-w-0 flex-1'>
                        <p className='truncate font-semibold'>{group.name}</p>
                        <p className='text-sm text-muted-foreground'>
                            {members} · {status}
                        </p>
                    </div>
                </Link>

                {group._count.transactions > 0 && (
                    <div className='flex gap-2.5'>
                        <div className='shrink-0 rounded-lg bg-secondary p-3'>
                            <p className='text-xs text-muted-foreground'>
                                {net > SETTLED_EPSILON
                                    ? 'Owed to you'
                                    : net < -SETTLED_EPSILON
                                      ? 'You owe'
                                      : 'Your balance'}
                            </p>
                            <p
                                className={cn(
                                    'mt-0.5 font-semibold tabular-nums',
                                    net > SETTLED_EPSILON && 'text-success',
                                    net < -SETTLED_EPSILON && 'text-destructive'
                                )}
                            >
                                {formatAmount(
                                    Math.abs(net) <= SETTLED_EPSILON
                                        ? 0
                                        : Math.abs(net),
                                    group.currency
                                )}
                            </p>
                        </div>
                        {lastExpense && (
                            <div className='min-w-0 flex-1 rounded-lg bg-secondary p-3'>
                                <p className='text-xs text-muted-foreground'>
                                    Last expense
                                </p>
                                <p className='mt-0.5 truncate font-semibold'>
                                    {lastExpense.description} ·{' '}
                                    {formatDistanceToNowStrict(
                                        lastExpense.createdAt,
                                        { addSuffix: true }
                                    )}
                                </p>
                            </div>
                        )}
                    </div>
                )}

                <div className='flex gap-2.5'>
                    {group.isLocked ? (
                        <div className='flex h-9 flex-1 items-center justify-center gap-2 rounded-md bg-secondary text-sm font-medium text-muted-foreground'>
                            <Lock className='size-4' />
                            Settled and locked
                        </div>
                    ) : (
                        <Button asChild className='flex-1'>
                            <Link
                                to='/g/$group'
                                params={{ group: group.id }}
                                search={{ t: 'expenses', drawer: true }}
                            >
                                <Plus /> Add expense
                            </Link>
                        </Button>
                    )}
                    {debts > 0 && (
                        <Button asChild variant='outline' className='flex-1'>
                            <Link
                                to='/g/$group'
                                params={{ group: group.id }}
                                search={{ t: 'debts' }}
                            >
                                Settle up
                            </Link>
                        </Button>
                    )}
                </div>
            </CardContent>
        </Card>
    )
}

function MonthStats({
    stats,
    onCurrencyChange
}: {
    stats: MonthlyStats
    onCurrencyChange: (currency: string) => void
}) {
    const { currency, months } = stats
    const category = stats.topCategory
        ? transactionCategories[
              stats.topCategory.category as keyof typeof transactionCategories
          ]
        : undefined
    const max = Math.max(...months.map(month => month.total))
    const tilesAfter = [stats.topCategory, stats.topPartner].filter(
        Boolean
    ).length

    return (
        <section className='space-y-2.5'>
            <div className='flex min-h-7 items-center justify-between gap-2'>
                <SectionLabel>This month · {currency}</SectionLabel>
                {stats.currencies.length > 1 && (
                    <div
                        role='radiogroup'
                        aria-label='Currency for monthly stats'
                        className='flex gap-1 overflow-x-auto [scrollbar-width:none]'
                    >
                        {stats.currencies.map(code => (
                            <Button
                                key={code}
                                role='radio'
                                aria-checked={code === currency}
                                size='sm'
                                variant={
                                    code === currency ? 'default' : 'outline'
                                }
                                className='h-7 shrink-0 rounded-full px-3 font-mono text-xs'
                                onClick={() => onCurrencyChange(code)}
                            >
                                {code}
                            </Button>
                        ))}
                    </div>
                )}
            </div>
            <div className='grid grid-cols-2 gap-2.5'>
                <StatTile
                    // Full width only when the tiles after it would otherwise leave
                    // one alone on a row: with one other tile they sit side by side
                    className={cn(tilesAfter !== 1 && 'col-span-2')}
                    label='Your spending'
                    hint={
                        stats.change === null
                            ? 'Your share of expenses'
                            : `${stats.change >= 0 ? '↑' : '↓'} ${Math.round(Math.abs(stats.change) * 100)}% vs last month`
                    }
                >
                    <p className='text-xl font-semibold tabular-nums'>
                        {formatAmount(stats.spent, currency)}
                    </p>
                </StatTile>
                {stats.topCategory && (
                    <StatTile
                        label='Top category'
                        hint={`${Math.round(stats.topCategory.share * 100)}% of your share`}
                    >
                        <div className='flex items-center gap-2'>
                            <span className='grid size-8 shrink-0 place-items-center rounded-lg bg-secondary'>
                                {category?.emoji ?? '📦'}
                            </span>
                            <p className='truncate font-semibold'>
                                {category?.label ?? 'Other'}
                            </p>
                        </div>
                    </StatTile>
                )}
                {stats.topPartner && (
                    <StatTile
                        label='Split most with'
                        hint={`${stats.topPartner.count} shared expense${stats.topPartner.count === 1 ? '' : 's'}`}
                    >
                        <div className='flex items-center gap-2'>
                            <Avatar className='size-8 border'>
                                <AvatarFallback className='text-xs'>
                                    {initialsOf(stats.topPartner.name)}
                                </AvatarFallback>
                            </Avatar>
                            <p className='truncate font-semibold'>
                                {stats.topPartner.name.split(' ')[0]}
                            </p>
                        </div>
                    </StatTile>
                )}
            </div>

            {max > 0 && (
                <Card>
                    <CardContent className='space-y-4 p-4'>
                        <p className='font-semibold'>
                            Your share, last 6 months
                        </p>
                        <div
                            role='img'
                            aria-label={`Monthly spending: ${months
                                .map(
                                    month =>
                                        `${month.label} ${formatAmount(month.total, currency)}`
                                )
                                .join(', ')}`}
                            className='flex gap-2.5'
                        >
                            {months.map((month, i) => {
                                const current = i === months.length - 1
                                return (
                                    <div
                                        key={month.label}
                                        title={formatAmount(
                                            month.total,
                                            currency
                                        )}
                                        className='flex flex-1 flex-col items-center gap-1.5'
                                    >
                                        <div className='flex h-20 w-full items-end'>
                                            <div
                                                className={cn(
                                                    'w-full rounded-md',
                                                    current
                                                        ? 'bg-primary'
                                                        : 'bg-muted-foreground/25'
                                                )}
                                                style={{
                                                    height: Math.max(
                                                        4,
                                                        (month.total / max) * 80
                                                    )
                                                }}
                                            />
                                        </div>
                                        <span
                                            className={cn(
                                                'text-xs',
                                                current
                                                    ? 'font-semibold'
                                                    : 'text-muted-foreground'
                                            )}
                                        >
                                            {month.label}
                                        </span>
                                    </div>
                                )
                            })}
                        </div>
                    </CardContent>
                </Card>
            )}
        </section>
    )
}

function StatTile({
    label,
    hint,
    children,
    className
}: {
    label: string
    hint: string
    children: ReactNode
    className?: string
}) {
    return (
        <Card className={className}>
            <CardContent className='space-y-1.5 p-3.5'>
                <p className='text-sm text-muted-foreground'>{label}</p>
                {children}
                <p className='truncate text-xs text-muted-foreground'>{hint}</p>
            </CardContent>
        </Card>
    )
}

const STEPS = [
    { title: 'Create a group', subtitle: 'A trip, a flat, a dinner' },
    {
        title: 'Invite your friends',
        subtitle: 'Share a link or add them by email'
    },
    { title: 'Add an expense', subtitle: 'We work out who owes what' }
]

function GetStarted() {
    const [, toggle] = useDrawerSlice()

    return (
        <Card>
            <CardContent className='space-y-1 p-5'>
                <SectionLabel>Get started</SectionLabel>
                <h2 className='pt-1 text-xl font-bold tracking-tight'>
                    Split your first bill
                </h2>
                <p className='text-sm text-muted-foreground'>
                    Your active group, balances and monthly stats will show up
                    here.
                </p>
                <ol className='py-2'>
                    {STEPS.map((step, i) => (
                        <li key={step.title}>
                            {i > 0 && <Separator />}
                            <div className='flex items-center gap-3 py-3'>
                                <span
                                    className={cn(
                                        'grid size-7 place-items-center rounded-full border font-mono text-xs font-semibold',
                                        i === 0
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'text-muted-foreground'
                                    )}
                                >
                                    {i + 1}
                                </span>
                                <div>
                                    <p className='font-semibold'>
                                        {step.title}
                                    </p>
                                    <p className='text-sm text-muted-foreground'>
                                        {step.subtitle}
                                    </p>
                                </div>
                            </div>
                        </li>
                    ))}
                </ol>
                <div className='flex flex-col gap-2.5'>
                    {/* The create-group drawer lives on Groups; opening it first means it's
                        already open when that page mounts */}
                    <Button asChild>
                        <Link
                            to='/groups'
                            onClick={() =>
                                toggle('isCreateGroupDrawerOpen', true)
                            }
                        >
                            <Plus /> Create a group
                        </Link>
                    </Button>
                    <Button asChild variant='outline'>
                        <Link to='/scan-qr-code'>I have an invite</Link>
                    </Button>
                </div>
            </CardContent>
        </Card>
    )
}
