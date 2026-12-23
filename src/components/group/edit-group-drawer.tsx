import { useState } from 'react'
import { useRouter } from '@tanstack/react-router'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { toast } from 'sonner'
import { format } from 'date-fns'

import { useUpdateGroupMutation } from '@/app/services/group'

import {
    convertAmount,
    formatAmount,
    getErrorMessage,
    sanitizeNumberInput
} from '@/lib/utils'

import type { SingleGroup } from '@/types/group'

import { Loader, Pencil } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage
} from '@/components/ui/form'
import {
    Drawer,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger
} from '@/components/ui/drawer'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from '@/components/ui/select'

const GroupSchema = z
    .object({
        name: z.string().min(4, {
            message: 'Name must be at least 4 characters.'
        }),
        currency: z.string().min(1),
        // Empty means the group only settles up in its own currency
        settleCurrency: z.string(),
        settleRate: z.string(),
        cover: z.instanceof(File).optional()
    })
    .superRefine(({ settleCurrency, settleRate }, ctx) => {
        if (settleCurrency && !(Number(settleRate) > 0))
            ctx.addIssue({
                code: 'custom',
                path: ['settleRate'],
                message: 'Enter the exchange rate'
            })
    })
type GroupData = z.infer<typeof GroupSchema>

// Stands for "no settle-up currency" in the picker, which can't have an empty value
const NO_SETTLE_CURRENCY = 'NONE'

type Props = {
    data: SingleGroup
}

const currencyOptions = [
    { code: 'EUR', name: 'Euro' },
    { code: 'ALL', name: 'Albanian Lek' },
    { code: 'USD', name: 'US Dollar' },
    { code: 'GBP', name: 'British Pound' },
    { code: 'JPY', name: 'Japanese Yen' },
    { code: 'CHF', name: 'Swiss Franc' },
    { code: 'CNY', name: 'Chinese Yuan' },
    { code: 'INR', name: 'Indian Rupee' }
]

const EditGroupSheet = ({ data }: Props) => {
    const [open, setOpen] = useState(false)
    const form = useForm<GroupData>({
        resolver: zodResolver(GroupSchema),
        defaultValues: {
            name: data.name,
            currency: data.currency,
            settleCurrency: data.settleCurrency ?? '',
            settleRate: data.settleRate != null ? String(data.settleRate) : ''
        }
    })

    const settleCurrency = form.watch('settleCurrency')
    const rate = Number(form.watch('settleRate'))
    // A real debt makes a backwards rate obvious; otherwise a round example
    const example = data.settlements[0]?.amount ?? 100

    const [updateGroup, { isLoading }] = useUpdateGroupMutation()

    const router = useRouter()

    const onSubmit = async (fields: GroupData) => {
        try {
            await updateGroup({
                id: data.id,
                ...fields,
                settleCurrency: fields.settleCurrency || null,
                settleRate: fields.settleCurrency
                    ? Number(fields.settleRate)
                    : null
            }).unwrap()
            setOpen(false)
            form.reset({ ...fields, cover: undefined })
            toast.success('Group updated successfully')
            router.invalidate()
        } catch (error) {
            toast.error(getErrorMessage(error))
        }
    }

    return (
        <Drawer open={open} onOpenChange={setOpen}>
            <DrawerTrigger asChild>
                <Button size={'icon'} variant={'ghost'}>
                    <Pencil />
                </Button>
            </DrawerTrigger>
            <DrawerContent>
                <DrawerHeader>
                    <DrawerTitle>EDIT GROUP</DrawerTitle>
                    <DrawerDescription>
                        {data.name} | By {data.createdBy.name} at{' '}
                        {format(data.createdAt, 'dd MMM yy')}
                    </DrawerDescription>
                </DrawerHeader>
                <Form {...form}>
                    <form
                        id='group-form'
                        onSubmit={form.handleSubmit(onSubmit)}
                        className='space-y-4 px-4'
                    >
                        <FormField
                            control={form.control}
                            name='name'
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Group Name</FormLabel>
                                    <FormControl>
                                        <Input
                                            placeholder={data.name}
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name='currency'
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Currency</FormLabel>
                                    <Select
                                        disabled
                                        onValueChange={field.onChange}
                                        defaultValue={field.value}
                                    >
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder='Select currency' />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {currencyOptions.map(currency => (
                                                <SelectItem
                                                    key={currency.code}
                                                    value={currency.code}
                                                >
                                                    {currency.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name='settleCurrency'
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Settle up in</FormLabel>
                                    <Select
                                        onValueChange={value => {
                                            const code =
                                                value === NO_SETTLE_CURRENCY
                                                    ? ''
                                                    : value
                                            field.onChange(code)
                                            // A rate only means something for the currency it was typed for
                                            form.setValue(
                                                'settleRate',
                                                code === data.settleCurrency &&
                                                    data.settleRate != null
                                                    ? String(data.settleRate)
                                                    : ''
                                            )
                                        }}
                                        value={
                                            field.value || NO_SETTLE_CURRENCY
                                        }
                                    >
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem
                                                value={NO_SETTLE_CURRENCY}
                                            >
                                                {data.currency} only
                                            </SelectItem>
                                            {currencyOptions
                                                .filter(
                                                    currency =>
                                                        currency.code !==
                                                        data.currency
                                                )
                                                .map(currency => (
                                                    <SelectItem
                                                        key={currency.code}
                                                        value={currency.code}
                                                    >
                                                        {currency.name}
                                                    </SelectItem>
                                                ))}
                                        </SelectContent>
                                    </Select>
                                    <FormDescription>
                                        For trips: expenses stay in{' '}
                                        {data.currency}, and debts are also
                                        shown in your home currency so you can
                                        pay each other back in it.
                                    </FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        {settleCurrency && (
                            <FormField
                                control={form.control}
                                name='settleRate'
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Exchange rate</FormLabel>
                                        <div className='flex items-center gap-2'>
                                            <span className='font-mono text-sm whitespace-nowrap'>
                                                1 {data.currency} =
                                            </span>
                                            <FormControl>
                                                <Input
                                                    inputMode='decimal'
                                                    placeholder='0.00'
                                                    aria-label={`${settleCurrency} for 1 ${data.currency}`}
                                                    {...field}
                                                    onChange={e =>
                                                        field.onChange(
                                                            sanitizeNumberInput(
                                                                e.target.value,
                                                                8
                                                            )
                                                        )
                                                    }
                                                />
                                            </FormControl>
                                            <span className='font-mono text-sm'>
                                                {settleCurrency}
                                            </span>
                                        </div>
                                        {rate > 0 && (
                                            <FormDescription>
                                                {formatAmount(
                                                    example,
                                                    data.currency
                                                )}{' '}
                                                becomes{' '}
                                                {formatAmount(
                                                    convertAmount(
                                                        example,
                                                        rate,
                                                        settleCurrency
                                                    ),
                                                    settleCurrency
                                                )}
                                            </FormDescription>
                                        )}
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        )}
                        <FormField
                            control={form.control}
                            name='cover'
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Cover</FormLabel>
                                    <FormControl>
                                        <Input
                                            type='file'
                                            onChange={e => {
                                                if (e.target.files?.length)
                                                    field.onChange(
                                                        e.target.files[0]
                                                    )
                                            }}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </form>
                </Form>
                <DrawerFooter>
                    <Button form='group-form' type='submit' className='w-full'>
                        {isLoading ? (
                            <Loader className='animate-spin' />
                        ) : (
                            'Update'
                        )}
                    </Button>
                </DrawerFooter>
            </DrawerContent>
        </Drawer>
    )
}

export default EditGroupSheet
