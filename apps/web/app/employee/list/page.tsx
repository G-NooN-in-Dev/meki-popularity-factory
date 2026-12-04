import type { Metadata } from 'next'

export const metadata: Metadata = {
	title: '사원 목록',
	robots: {
		index: false,
		follow: false
	}
}

function EmployeeListPage() {
	return (
		<main className="flex flex-col gap-2">
			<h1 className="text-2xl font-semibold tracking-tight">사원 목록</h1>
			<p>추가 예정입니다.</p>
		</main>
	)
}

export default EmployeeListPage
