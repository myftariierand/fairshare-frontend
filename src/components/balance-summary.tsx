import { useMemo } from 'react'

import { computeBalancesByCurrency, SETTLED_EPSILON } from '@/lib/balances'
import { formatAmount } from '@/lib/utils'
import type { Group } from '@/types/user'

import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { SectionLabel } from '@/components/section-label'

// What you're owed vs. what you owe, one block per currency
export function BalanceSummary({
    userId,
    transactions
}: {
    userId: string
    transactions: Group['transactions']
}) {
    const byCurrency = useMemo(
        () => computeBalancesByCurrency(userId, transactions),
        [userId, transactions]
    )
    const currencies = Object.keys(byCurrency)

    if (!currencies.length) {
        return (
            <Card>
                <CardContent className='p-5 space-y-1'>
                    <SectionLabel>Balance</SectionLabel>
                    <p className='text-muted-foreground'>
                        No balances yet. Add an expense to a group to get
                        started.
                    </p>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardContent className='p-5'>
                {currencies.map((currency, index) => {
                    const { net, owedToYou, youOwe } = byCurrency[currency]
                    const total = owedToYou + youOwe
                    const settled = Math.abs(net) <= SETTLED_EPSILON
                    const status = settled
                        ? 'All square'
                        : net > 0
                          ? "You're owed"
                          : 'You owe'

                    return (
                        <div key={currency}>
                            {index > 0 && <Separator className='my-5' />}
                            <div className='flex items-center justify-between'>
                                <SectionLabel>
                                    Net balance · {currency}
                                </SectionLabel>
                                <span className='rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-muted-foreground'>
                                    {status}
                                </span>
                            </div>
                            <p
                                className={
                                    'mt-2 text-3xl font-semibold tracking-tight tabular-nums ' +
                                    (settled
                                        ? ''
                                        : net > 0
                                          ? 'text-success'
                                          : 'text-destructive')
                                }
                            >
                                {formatAmount(
                                    settled ? 0 : net,
                                    currency,
                                    settled ? 'auto' : 'always'
                                )}
                            </p>

                            <div className='mt-4 flex gap-4'>
                                <div className='flex-1'>
                                    <div className='flex items-center gap-1 text-sm text-muted-foreground'>
                                        <ArrowDownLeft className='size-3.5 text-success' />
                                        Owed to you
                                    </div>
                                    <p className='mt-0.5 font-semibold tabular-nums text-success'>
                                        {formatAmount(owedToYou, currency)}
                                    </p>
                                </div>
                                <div className='flex-1'>
                                    <div className='flex items-center gap-1 text-sm text-muted-foreground'>
                                        <ArrowUpRight className='size-3.5 text-destructive' />
                                        You owe
                                    </div>
                                    <p className='mt-0.5 font-semibold tabular-nums text-destructive'>
                                        {formatAmount(youOwe, currency)}
                                    </p>
                                </div>
                            </div>

                            {total > SETTLED_EPSILON && (
                                <div className='mt-4 flex h-1.5 gap-1 overflow-hidden rounded-full'>
                                    {owedToYou > 0 && (
                                        <div
                                            className='rounded-full bg-success'
                                            style={{ flex: owedToYou }}
                                        />
                                    )}
                                    {youOwe > 0 && (
                                        <div
                                            className='rounded-full bg-destructive'
                                            style={{ flex: youOwe }}
                                        />
                                    )}
                                </div>
                            )}
                        </div>
                    )
                })}
            </CardContent>
        </Card>
    )
}
