import type { Metadata } from 'next'

import TodayRecruitmentPanel from '@/features/employee/today-recruitment-panel'
import LiveRefresh from '@/features/recruitment/live-refresh'
import { loadEmployeeTodayRecruitmentPage } from '@/libs/employee-today-recruitment.loader'
import { PAGE_META } from '@/libs/page-meta-constants'

export const metadata: Metadata = {
	...PAGE_META.employee,
	robots: {
		index: false,
		follow: false
	}
}

async function EmployeeTodayRecruitmentPage() {
	const { activeEmployees, today, nowIso } = await loadEmployeeTodayRecruitmentPage()

	return (
		<main className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto">
			<LiveRefresh />
			<div className="flex flex-col gap-2">
				<h1 className="text-2xl font-semibold tracking-tight">오늘의 모집공고</h1>
				<p className="text-muted-foreground text-sm">
					신청할 사원을 선택하고 비밀번호를 설정하세요. 모집공고가 오픈되면 실시간으로 자리가 배치됩니다.
				</p>
			</div>

			<TodayRecruitmentPanel activeEmployees={activeEmployees} today={today} nowIso={nowIso} />
		</main>
	)
}

export default EmployeeTodayRecruitmentPage
