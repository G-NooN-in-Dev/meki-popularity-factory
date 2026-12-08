import ContentPending from '@/components/content-pending'

function EmployeeListLoading() {
	return (
		<main className="flex min-h-0 flex-1 flex-col gap-6 overflow-hidden">
			<h1 className="shrink-0 text-2xl font-semibold tracking-tight">사원 목록</h1>
			<ContentPending />
		</main>
	)
}

export default EmployeeListLoading
