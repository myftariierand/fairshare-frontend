import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

// Small uppercase heading above a block, as on the profile balance ticket
export function SectionLabel({
    children,
    className
}: {
    children: ReactNode
    className?: string
}) {
    return (
        <div
            className={cn(
                'font-mono text-[10px] uppercase text-muted-foreground',
                className
            )}
            style={{ letterSpacing: '0.14em' }}
        >
            {children}
        </div>
    )
}
