'use client'

import { Switch } from '@base-ui/react/switch'
import { cn } from '@shared/ui/utils'
import { Citrus, Grape } from 'lucide-react'
import { useTheme } from 'next-themes'

import { useIsClient } from '@/hooks/use-is-client'

function ThemeToggle({ className }: { className?: string }) {
	const { resolvedTheme, setTheme } = useTheme()
	const isClient = useIsClient()
	const isDark = isClient && resolvedTheme === 'dark'

	return (
		<Switch.Root
			checked={isDark}
			disabled={!isClient}
			aria-label={isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}
			onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
			className={cn(
				'bg-muted relative inline-flex h-10 w-20 shrink-0 cursor-pointer items-center rounded-full p-1',
				'focus-visible:ring-ring/50 outline-none focus-visible:ring-3',
				'data-disabled:cursor-not-allowed data-disabled:opacity-50',
				className
			)}
		>
			{/* 트랙 전체가 스위치, thumb은 원형 칩 + 아이콘 */}
			<Switch.Thumb
				className={cn(
					'pointer-events-none flex size-8 items-center justify-center rounded-full',
					'bg-background border-border border shadow-xs',
					'transition-[translate,box-shadow] duration-300',
					'data-checked:translate-x-10 data-unchecked:translate-x-0'
				)}
			>
				{isDark ? (
					<Grape className="text-grape-400 size-4" strokeWidth={2.25} />
				) : (
					<Citrus className="text-tangerine-600 size-4" strokeWidth={2.25} />
				)}
			</Switch.Thumb>
		</Switch.Root>
	)
}

export { ThemeToggle }
