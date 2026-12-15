import type { PropsWithChildren } from 'react'

import type { AppNavItem } from '@/components/app-nav'
import AppShell from '@/components/app-shell'

const EMPLOYEE_NAV_ITEMS = [
	{ href: '/employee', label: '오늘의 모집공고', exact: true },
	{ href: '/employee/list', label: '사원 목록', exact: false }
] as const satisfies readonly AppNavItem[]

function EmployeeShell({ children }: PropsWithChildren) {
	return (
		<AppShell title="사원 페이지" navLabel="사원 메뉴" navItems={EMPLOYEE_NAV_ITEMS}>
			{children}
		</AppShell>
	)
}

export default EmployeeShell
