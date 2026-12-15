import type { PropsWithChildren } from 'react'

import type { AppNavItem } from '@/components/app-nav'
import AppShell from '@/components/app-shell'

const ADMIN_NAV_ITEMS = [
	{ href: '/admin', label: '오늘의 모집공고', exact: true },
	{ href: '/admin/employees', label: '사원 관리', exact: false },
	{ href: '/admin/recruitment', label: '모집공고 관리', exact: false },
	{ href: '/admin/notice', label: '공지 관리', exact: false }
] as const satisfies readonly AppNavItem[]

function AdminShell({ children }: PropsWithChildren) {
	return (
		<AppShell title="관리자 페이지" navLabel="관리자 메뉴" navItems={ADMIN_NAV_ITEMS}>
			{children}
		</AppShell>
	)
}

export default AdminShell
