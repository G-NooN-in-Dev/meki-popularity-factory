import { Button } from '@shared/ui/button'
import Link from 'next/link'
import type { PropsWithChildren } from 'react'

import { ThemeToggle } from '@/components/theme-toggle'
import { EmployeeNav } from '@/features/employee/employee-nav'

function EmployeeShell({ children }: PropsWithChildren) {
	return (
		<div className="flex h-dvh flex-col overflow-hidden">
			{/* 뷰포트 고정. 헤더·내비·본문 공통 폭: max-w-content (88rem) */}
			<header className="border-border shrink-0 border-b">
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
			<div className="shrink-0">
				<EmployeeNav />
			</div>
			{/* overflow-hidden: 페이지 스크롤 대신 자식(테이블 등)이 내부 스크롤 */}
			<div className="max-w-content container mx-auto flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden px-4 py-8 md:px-6">
				{children}
			</div>
		</div>
	)
}

export default EmployeeShell
