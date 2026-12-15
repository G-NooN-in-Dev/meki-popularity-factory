import { getTodayRecruitmentDetail } from '@/libs/recruitment.server'
import type { TodayRecruitmentDetail } from '@/libs/recruitment-types'

type AdminDashboardPageData = {
	today: TodayRecruitmentDetail | null
}

/** 관리자 - 오늘의 모집공고 현황 */
async function loadAdminDashboardPage(): Promise<AdminDashboardPageData> {
	const today = await getTodayRecruitmentDetail()
	return { today }
}

export { loadAdminDashboardPage }
export type { AdminDashboardPageData }
