import { getTodayRecruitmentDetail, type TodayRecruitmentDetail } from '@/libs/recruitment.server'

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
