import type { Employee } from '@/libs/employees'
import { getEmployees } from '@/libs/employees.server'
import { getTodayRecruitmentDetail } from '@/libs/recruitment.server'
import type { TodayRecruitmentDetail } from '@/libs/recruitment-types'

type AdminRecruitmentPageData = {
	activeEmployees: Employee[]
	today: TodayRecruitmentDetail | null
}

/** 관리자 모집공고 관리 페이지 */
async function loadAdminRecruitmentPage(): Promise<AdminRecruitmentPageData> {
	const [employees, today] = await Promise.all([getEmployees(), getTodayRecruitmentDetail()])

	// 수정 시 이미 우대로 지정된 사원은 퇴사 처리됐더라도 선택 목록에 남겨 둔다
	const fixedEmployeeIds = new Set(
		(today?.members ?? []).filter((member) => member.role === 'fixed').map((member) => member.employeeId)
	)

	return {
		activeEmployees: employees.filter((employee) => employee.status === 'active' || fixedEmployeeIds.has(employee.id)),
		today
	}
}

export { loadAdminRecruitmentPage }
export type { AdminRecruitmentPageData }
