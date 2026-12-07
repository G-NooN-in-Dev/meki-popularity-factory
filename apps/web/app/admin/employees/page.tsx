import type { Metadata } from 'next'

import EmployeeCreateDialog from '@/features/admin/employee-create-dialog'
import EmployeeStatusTabs from '@/features/admin/employee-status-tabs'
import { requireAdminAuth } from '@/libs/admin-auth.server'
import { loadAdminEmployeesPage } from '@/libs/admin-employees.loader'
import { PAGE_META } from '@/libs/page-meta-constants'

export const metadata: Metadata = {
	...PAGE_META.adminEmployees,
	robots: {
		index: false,
		follow: false
	}
}

async function AdminEmployeesPage() {
	await requireAdminAuth()
	const { employees } = await loadAdminEmployeesPage()

	return (
		<main className="flex min-h-0 flex-1 flex-col gap-6 overflow-hidden">
			<div className="flex shrink-0 items-center justify-between gap-4">
				<h1 className="text-2xl font-semibold tracking-tight">사원 관리</h1>
				<EmployeeCreateDialog />
			</div>
			<EmployeeStatusTabs employees={employees} />
		</main>
	)
}

export default AdminEmployeesPage
