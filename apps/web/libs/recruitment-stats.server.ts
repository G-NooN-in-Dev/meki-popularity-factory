import { getDb } from '@/libs/db.server'
import { recruitmentResults } from '@/libs/db/schema'
import type { Employee } from '@/libs/employees'
import { getKstMonthRange, getKstWeekRange } from '@/libs/kst-date'
import { isSeatedRecruitmentRole } from '@/libs/recruitment-constants'
import type { EmployeeRecruitmentStats, RecruitmentApplyTopEntry } from '@/libs/recruitment-stats'

type RecruitmentCountBucket = {
	seatedCount: number
	waitlistedCount: number
	preferredCount: number
}

type DashboardRecruitmentStats = {
	stats: EmployeeRecruitmentStats[]
	weeklyTop: RecruitmentApplyTopEntry[]
	monthlyTop: RecruitmentApplyTopEntry[]
}

const APPLY_TOP_LIMIT = 3

function emptyCountBucket(): RecruitmentCountBucket {
	return { seatedCount: 0, waitlistedCount: 0, preferredCount: 0 }
}

function isInRange(startsAt: Date, start: Date, end: Date) {
	return startsAt >= start && startsAt < end
}

/** 기간 안 최종 배치 횟수로 TOP N. 동점이면 이름 오름차순 */
function buildApplyTop(employees: Employee[], counts: Map<number, number>, limit: number): RecruitmentApplyTopEntry[] {
	return employees
		.map((employee) => ({
			employeeId: employee.id,
			name: employee.name,
			applyCount: counts.get(employee.id) ?? 0
		}))
		.filter((entry) => entry.applyCount > 0)
		.sort((a, b) => b.applyCount - a.applyCount || a.name.localeCompare(b.name, 'ko'))
		.slice(0, limit)
		.map((entry, index) => ({ ...entry, rank: index + 1 }))
}

/** 삭제된 공고의 최종 배치를 사원별 누적·주간·월간으로 집계한다 */
async function getDashboardRecruitmentStats(
	employees: Employee[],
	now: Date = new Date()
): Promise<DashboardRecruitmentStats> {
	const db = getDb()
	const rows = await db
		.select({
			employeeId: recruitmentResults.employeeId,
			role: recruitmentResults.role,
			startsAt: recruitmentResults.startsAt
		})
		.from(recruitmentResults)

	const counts = new Map<number, RecruitmentCountBucket>()
	const weeklyCounts = new Map<number, number>()
	const monthlyCounts = new Map<number, number>()
	const week = getKstWeekRange(now)
	const month = getKstMonthRange(now)

	for (const row of rows) {
		const bucket = counts.get(row.employeeId) ?? emptyCountBucket()

		if (row.role === 'fixed') {
			bucket.seatedCount += 1
			bucket.preferredCount += 1
		} else if (isSeatedRecruitmentRole(row.role)) {
			bucket.seatedCount += 1
		} else if (row.role === 'waitlisted') {
			bucket.waitlistedCount += 1
		}

		counts.set(row.employeeId, bucket)

		if (isInRange(row.startsAt, week.start, week.end)) {
			weeklyCounts.set(row.employeeId, (weeklyCounts.get(row.employeeId) ?? 0) + 1)
		}

		if (isInRange(row.startsAt, month.start, month.end)) {
			monthlyCounts.set(row.employeeId, (monthlyCounts.get(row.employeeId) ?? 0) + 1)
		}
	}

	const stats = employees.map((employee) => {
		const bucket = counts.get(employee.id) ?? emptyCountBucket()

		return {
			employeeId: employee.id,
			name: employee.name,
			status: employee.status,
			listOrder: employee.listOrder,
			...bucket
		}
	})

	return {
		stats,
		weeklyTop: buildApplyTop(employees, weeklyCounts, APPLY_TOP_LIMIT),
		monthlyTop: buildApplyTop(employees, monthlyCounts, APPLY_TOP_LIMIT)
	}
}

export { getDashboardRecruitmentStats }
export type { DashboardRecruitmentStats }
