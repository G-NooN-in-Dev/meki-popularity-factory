import type { Metadata } from 'next'

import EmployeeList from '@/features/admin/employee-list'
import { loadEmployeeListPage } from '@/libs/employee-list.loader'

export const metadata: Metadata = {
	title: '사원 목록',
	robots: {
		index: false,
		follow: false
	}
}

async function EmployeeListPage() {
	const { employees } = await loadEmployeeListPage()

	return (
		<main className="flex min-h-0 flex-1 flex-col gap-6 overflow-hidden">
			<h1 className="shrink-0 text-2xl font-semibold tracking-tight">사원 목록</h1>
			<EmployeeList employees={employees} emptyMessage="재직 중인 사원이 없습니다." showEdit={false} />
		</main>
	)
}

export default EmployeeListPage
