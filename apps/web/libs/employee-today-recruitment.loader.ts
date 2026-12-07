import { type Employee, getEmployees } from '@/libs/employees.server'
import { getTodayRecruitmentDetail, type TodayRecruitmentDetail } from '@/libs/recruitment.server'

type EmployeeTodayRecruitmentPageData = {
	activeEmployees: Employee[]
	today: TodayRecruitmentDetail | null
	/** 서버 시각 (신청 오픈 비교·클라 동기화용) */
	nowIso: string
}

/** 사원 — 오늘의 모집공고 */
async function loadEmployeeTodayRecruitmentPage(): Promise<EmployeeTodayRecruitmentPageData> {
	const [employees, today] = await Promise.all([getEmployees(), getTodayRecruitmentDetail()])

	return {
		activeEmployees: employees.filter((employee) => employee.status === 'active'),
		today,
		nowIso: new Date().toISOString()
	}
}

export { loadEmployeeTodayRecruitmentPage }
export type { EmployeeTodayRecruitmentPageData }
