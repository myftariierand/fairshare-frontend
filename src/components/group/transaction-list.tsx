import { Link } from '@tanstack/react-router'
import { format } from 'date-fns'

import { Route } from '@/routes/_auth/g/$group'

import { useGetTransactionsQuery } from '@/app/services/transaction'

import { cn, formatAmount } from '@/lib/utils'
import { transactionCategories } from '@/lib/get-transaction-icon'

import { TransactionType } from '@/types/common'

import { Inbox } from 'lucide-react'

const TransactionList = () => {
    const params = Route.useParams()
    const group = Route.useLoaderData()

    // What a settlement was paid as. The list leaves out the currency it was paid in, so that comes
    // from the group's own copy of the transaction.
    const settlementAmount = (id: string, amount: number) => {
        const paid = group.transactions.find(t => t.id === id)
        return paid?.paidCurrency && paid.paidAmount != null
            ? formatAmount(paid.paidAmount, paid.paidCurrency)
            : formatAmount(amount, group.currency)
    }

    const { data, isLoading, isError, isSuccess } = useGetTransactionsQuery({
        groupId: params.group
    })

    let content

    if (isLoading || isError) {
        content = (
            <div className='grid place-items-center mt-12 text-muted-foreground space-y-2'>
                <Inbox />
                <span className='text-sm font-medium'>No Transactions</span>
            </div>
        )
    }

    if (isSuccess) {
        if (!data.length) {
            content = (
                <div className='grid place-items-center mt-12 text-muted-foreground space-y-2'>
                    <Inbox />
                    <span className='text-sm font-medium'>No Transactions</span>
                </div>
            )
        } else {
            const grouped = data.reduce<Record<string, typeof data>>(
                (acc, curr) => {
                    const key = format(curr.createdAt, 'EEEE, dd MMM')

                    if (!acc[key]) acc[key] = []
                    acc[key].push(curr)

                    return acc
                },
                {}
            )

            content = (
                <div className='space-y-4'>
                    {Object.entries(grouped).map(([key, transactions]) => (
                        <div key={key} className='space-y-3 card'>
                            <span className='font-semibold block text-sm text-muted-foreground'>
                                {key}
                            </span>
                            <ul className='bg-card rounded-xl border divide-y divide-border'>
                                {transactions.map(transaction =>
                                    transaction.type ===
                                    TransactionType.expense ? (
                                        <li
                                            key={transaction.id}
                                            className='p-2'
                                        >
                                            <Link
                                                from='/g/$group'
                                                to='/g/$group/transactions/$transaction'
                                                params={{
                                                    transaction: transaction.id
                                                }}
                                                className='flex gap-3 items-center w-full h-auto'
                                            >
                                                <div className='[&_svg]:size-4 size-8 rounded-full shrink-0 text-muted-foreground bg-secondary grid place-content-center'>
                                                    {
                                                        transactionCategories[
                                                            transaction.category
                                                        ].emoji
                                                    }
                                                </div>
                                                <div className='flex-1 overflow-hidden text-ellipsis'>
                                                    <span className='font-semibold overflow-hidden text-ellipsis whitespace-nowrap'>
                                                        {
                                                            transaction.description
                                                        }
                                                    </span>
                                                    <div className='text-xs text-muted-foreground text-wrap whitespace-nowrap'>
                                                        <span className='font-semibold text-foreground'>
                                                            {
                                                                transaction.paidBy.split(
                                                                    ' '
                                                                )[0]
                                                            }
                                                        </span>{' '}
                                                        paid
                                                        <span className='inline-block mx-2 text-foreground'>
                                                            &#x2022;
                                                        </span>
                                                        {formatAmount(
                                                            transaction.amount,
                                                            group.currency
                                                        )}
                                                        <span className='inline-block mx-2 text-foreground'>
                                                            &#x2022;
                                                        </span>
                                                        {
                                                            transactionCategories[
                                                                transaction
                                                                    .category
                                                            ].label
                                                        }
                                                    </div>
                                                </div>
                                                <div className='flex flex-col items-end'>
                                                    <span className='text-xs text-muted-foreground'>
                                                        {transaction.balance < 0
                                                            ? 'You borrowed'
                                                            : transaction.balance ===
                                                                0
                                                              ? 'Not Involved'
                                                              : 'You lent'}
                                                    </span>
                                                    {transaction.balance !==
                                                        0 && (
                                                        <span
                                                            className={cn(
                                                                'font-semibold text-sm',
                                                                transaction.balance <
                                                                    0
                                                                    ? 'text-destructive'
                                                                    : transaction.balance ===
                                                                        0
                                                                      ? ''
                                                                      : 'text-success'
                                                            )}
                                                        >
                                                            {formatAmount(
                                                                Math.abs(
                                                                    transaction.balance
                                                                ),
                                                                group.currency
                                                            )}
                                                        </span>
                                                    )}
                                                </div>
                                            </Link>
                                        </li>
                                    ) : (
                                        <li
                                            key={transaction.id}
                                            className='text-sm p-2 text-center text-muted-foreground font-medium'
                                        >
                                            {transaction.description}
                                            <span className='font-mono text-xs'>
                                                {' '}
                                                &#x2022;{' '}
                                                {settlementAmount(
                                                    transaction.id,
                                                    transaction.amount
                                                )}
                                            </span>
                                        </li>
                                    )
                                )}
                            </ul>
                        </div>
                    ))}
                </div>
            )
        }
    }

    return content
}

export default TransactionList
