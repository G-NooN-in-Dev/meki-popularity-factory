import type { PropsWithChildren } from 'react'

import AdminShell from '@/features/admin/admin-shell'
import { isAdminAuthenticated } from '@/libs/admin-auth.server'

async function AdminLayout({ children }: PropsWithChildren) {
	const authenticated = await isAdminAuthenticated()

	// 로그인 전: 셸 없이 페이지만. 인증 후: 공통 내비 셸.
	if (!authenticated) {
		return children
	}

	return <AdminShell>{children}</AdminShell>
}

export default AdminLayout
