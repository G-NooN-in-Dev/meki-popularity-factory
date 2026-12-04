'use client'

import { Switch as SwitchPrimitive } from '@base-ui/react/switch'

import { cn } from './lib/utils'

export const switchSizeOptions = ['default', 'sm'] as const

type SwitchSize = (typeof switchSizeOptions)[number]

function Switch({
	className,
	thumbClassName,
	size = 'default',
	...props
}: SwitchPrimitive.Root.Props & {
	size?: SwitchSize
	thumbClassName?: string
}) {
	return (
		<SwitchPrimitive.Root
			data-slot="switch"
			data-size={size}
			className={cn(
				'peer group/switch focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:bg-primary data-unchecked:bg-input dark:data-unchecked:bg-input/80 data-[size=default]:w-padding-xl relative inline-flex shrink-0 cursor-pointer items-center rounded-full border border-transparent shadow-xs transition-all outline-none after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:ring-3 aria-invalid:ring-3 data-disabled:cursor-not-allowed data-disabled:opacity-50 data-[size=default]:h-[18.4px] data-[size=sm]:h-[14px] data-[size=sm]:w-[24px]',
				className
			)}
			{...props}
		>
			<SwitchPrimitive.Thumb
				data-slot="switch-thumb"
				className={cn(
					'bg-background dark:data-checked:bg-primary-foreground dark:data-unchecked:bg-foreground pointer-events-none block rounded-full ring-0 transition-transform group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3 group-data-[size=default]/switch:data-checked:translate-x-[calc(100%-2px)] group-data-[size=sm]/switch:data-checked:translate-x-[calc(100%-2px)] group-data-[size=default]/switch:data-unchecked:translate-x-0 group-data-[size=sm]/switch:data-unchecked:translate-x-0',
					thumbClassName
				)}
			/>
		</SwitchPrimitive.Root>
	)
}

export { Switch }

export type { SwitchSize }
