import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { format } from 'date-fns'

import { useGetActivitiesInfiniteQuery } from '@/app/services/activity'

import { AcitivityLog } from '@/types/acitivity'
import {
    FILTERS,
    getLogConfig,
    kindOf,
    type Kind
} from '@/components/activity/activity-log'

import { Dot, Loader } from 'lucide-react'
import { Button } from '@/components/ui/button'

export const Route = createFileRoute('/_auth/activity')({
    component: RouteComponent
})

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
                                        const config = getLogConfig(
                                            activity,
                                            user.id
                                        )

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
