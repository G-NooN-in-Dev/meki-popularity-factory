import { Button } from '@shared/ui/button'
import Link from 'next/link'
import type { PropsWithChildren } from 'react'

import { ThemeToggle } from '@/components/theme-toggle'
import { EmployeeNav } from '@/features/employee/employee-nav'

function EmployeeShell({ children }: PropsWithChildren) {
	return (
		<div className="flex flex-1 flex-col">
			<header className="border-border border-b">
				{/* 헤더·내비·본문 공통 폭: max-w-content (88rem). 토글은 헤더 행 안에 두어 separator와 겹치지 않게 함 */}
				<div className="max-w-content container mx-auto flex w-full min-w-0 items-center justify-between gap-4 p-4 md:px-6">
					<Link href="/" className="text-muted-foreground text-sm hover:underline">
						<Button variant="secondary" className="border-border w-full border hover:scale-105">
							홈
						</Button>
					</Link>
					<p className="text-lg font-medium tracking-tight">사원 페이지</p>
					<ThemeToggle />
				</div>
			</header>
			<EmployeeNav />
			<div className="max-w-content container mx-auto flex w-full min-w-0 flex-1 flex-col px-4 py-8 md:px-6">
				{children}
			</div>
		</div>
	)
}

export default EmployeeShell
