import type { PropsWithChildren } from 'react'

import { ThemeToggle } from '@/components/theme-toggle'
import { AdminNav } from '@/features/admin/admin-nav'

function AdminShell({ children }: PropsWithChildren) {
	return (
		<div className="flex flex-1 flex-col">
			<header className="border-border border-b">
				{/* 헤더·내비·본문 공통 폭: max-w-content (88rem). 토글은 헤더 행 안에 두어 separator와 겹치지 않게 함 */}
				<div className="max-w-content container mx-auto flex w-full min-w-0 items-center justify-between gap-4 px-4 py-4 md:px-6">
					<p className="text-sm font-medium tracking-tight">관리자 페이지</p>
					<ThemeToggle />
				</div>
			</header>
			<AdminNav />
			<div className="max-w-content container mx-auto flex w-full min-w-0 flex-1 flex-col px-4 py-8 md:px-6">
				{children}
			</div>
		</div>
	)
}

export default AdminShell
