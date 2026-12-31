import { getEmployees } from '@/libs/employees.server'
import { formatKstDate, getKstWeekRange, getKstYmd } from '@/libs/kst-date'
import { deleteExpiredRecruitment } from '@/libs/recruitment.server'
import type { EmployeeRecruitmentStats, RecruitmentApplyTopEntry } from '@/libs/recruitment-stats'
import { getDashboardRecruitmentStats } from '@/libs/recruitment-stats.server'

type AdminDashboardPageData = {
	stats: EmployeeRecruitmentStats[]
	weeklyTop: RecruitmentApplyTopEntry[]
	monthlyTop: RecruitmentApplyTopEntry[]
	weeklyRangeLabel: string
	monthlyRangeLabel: string
}

function formatRangeLabel(start: Date, endExclusive: Date) {
	const lastDay = new Date(endExclusive.getTime() - 24 * 60 * 60 * 1000)
	return `${formatKstDate(start)} ~ ${formatKstDate(lastDay)}`
}

/** 관리자 대시보드 — 만료 공고를 집계한 뒤 사원별 최종 선정 횟수와 기간별 TOP을 읽는다 */
async function loadAdminDashboardPage(): Promise<AdminDashboardPageData> {
	const now = new Date()
	const [, employees] = await Promise.all([deleteExpiredRecruitment(now), getEmployees()])
	const { stats, weeklyTop, monthlyTop } = await getDashboardRecruitmentStats(employees, now)
	const week = getKstWeekRange(now)
	const { year, month } = getKstYmd(now)

	return {
		stats,
		weeklyTop,
		monthlyTop,
		weeklyRangeLabel: formatRangeLabel(week.start, week.end),
		monthlyRangeLabel: `${year}년 ${month}월`
	}
}

export { loadAdminDashboardPage }
export type { AdminDashboardPageData }
