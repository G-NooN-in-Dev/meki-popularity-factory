import type { Metadata } from 'next'
import { Suspense } from 'react'

import ContentPending from '@/components/content-pending'
import EmployeeList from '@/features/employee/employee-list'
import { loadEmployeeListPage } from '@/libs/employee-list.loader'
import { PAGE_META } from '@/libs/page-meta-constants'

export const metadata: Metadata = {
	...PAGE_META.employeeList,
	robots: {
		index: false,
		follow: false
	}
}

function EmployeeListPage() {
	return (
		<main className="flex min-h-0 flex-1 flex-col gap-6 overflow-hidden">
			<h1 className="shrink-0 text-2xl font-semibold tracking-tight">사원 목록</h1>
			<Suspense fallback={<ContentPending />}>
				<EmployeeListContent />
			</Suspense>
		</main>
	)
}

async function EmployeeListContent() {
	const { employees } = await loadEmployeeListPage()

	return <EmployeeList employees={employees} emptyMessage="재직 중인 사원이 없습니다." showEdit={false} />
}

export default EmployeeListPage
