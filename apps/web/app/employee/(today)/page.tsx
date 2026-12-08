import type { Metadata } from 'next'
import { Suspense } from 'react'

import { DESCRIPTION, TITLE } from '@/app/employee/(today)/loading'
import ContentPending from '@/components/content-pending'
import PageHeading from '@/components/page-heading'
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

function EmployeeTodayRecruitmentPage() {
	return (
		<main className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto">
			<PageHeading title={TITLE} description={DESCRIPTION} />
			<Suspense fallback={<ContentPending />}>
				<EmployeeTodayRecruitmentContent />
			</Suspense>
		</main>
	)
}

async function EmployeeTodayRecruitmentContent() {
	const { activeEmployees, today, nowIso } = await loadEmployeeTodayRecruitmentPage()

	return (
		<>
			<LiveRefresh />
			<TodayRecruitmentPanel activeEmployees={activeEmployees} today={today} nowIso={nowIso} />
		</>
	)
}

export default EmployeeTodayRecruitmentPage
