import type { Metadata } from 'next'

export const metadata: Metadata = {
	title: '금일의 모집공고',
	robots: {
		index: false,
		follow: false
	}
}

function EmployeeTodayRecruitmentPage() {
	return (
		<main className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
			<h1 className="text-2xl font-semibold tracking-tight">금일의 모집공고</h1>
			<p>추가 예정입니다.</p>
		</main>
	)
}

export default EmployeeTodayRecruitmentPage
