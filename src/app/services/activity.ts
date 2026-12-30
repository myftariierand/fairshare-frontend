import { api } from '@/app/api'

import type { AcitivityLog } from '@/types/acitivity'

type ActivityPage = {
    data: AcitivityLog[]
    pagination: { page: number; totalPages: number }
}

export const activityApi = api.injectEndpoints({
    endpoints: builder => ({
        // Pages of 15, newest first. Invalidating the tag refetches every loaded page.
        getActivities: builder.infiniteQuery<ActivityPage, void, number>({
            infiniteQueryOptions: {
                initialPageParam: 1,
                // Query params can come back as a string, so make the page a number
                getNextPageParam: (lastPage, _allPages, lastPageParam) =>
                    lastPageParam < lastPage.pagination.totalPages
                        ? lastPageParam + 1
                        : undefined
            },
            query: ({ pageParam }) => ({
                url: '/activity-logs',
                method: 'GET',
                params: { page: pageParam }
            }),
            providesTags: () => [{ type: 'Activity', id: 'LIST' }]
        })
    })
})

export const { useGetActivitiesInfiniteQuery } = activityApi
