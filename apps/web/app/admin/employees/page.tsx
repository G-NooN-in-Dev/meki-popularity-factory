import type { Metadata } from 'next'

import { requireAdminAuth } from '@/libs/admin-auth.server'

export const metadata: Metadata = {
	title: '사원 관리',
	robots: {
		index: false,
		follow: false
	}
}

async function AdminEmployeesPage() {
	await requireAdminAuth()

	return (
		<main className="flex flex-col gap-2">
			<h1 className="text-2xl font-semibold tracking-tight">사원 관리</h1>
		</main>
	)
}

export default AdminEmployeesPage
