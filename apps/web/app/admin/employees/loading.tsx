import { Skeleton } from '@shared/ui/skeleton'

import AdminEmployeesSkeleton from '@/components/admin-employees-skeleton'

function AdminEmployeesLoading() {
	return (
		<main className="flex min-h-0 flex-1 flex-col gap-6 overflow-hidden">
			<div className="flex shrink-0 items-center justify-between gap-4">
				<h1 className="text-2xl font-semibold tracking-tight">사원 관리</h1>
				<Skeleton className="h-9 w-24" />
			</div>
			<AdminEmployeesSkeleton />
		</main>
	)
}

export default AdminEmployeesLoading
