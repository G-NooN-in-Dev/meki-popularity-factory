import { connection } from 'next/server'

import type { Employee } from '@/libs/employees'
import { getEmployees } from '@/libs/employees.server'
import { getTodayRecruitmentDetail } from '@/libs/recruitment.server'
import type { TodayRecruitmentDetail } from '@/libs/recruitment-types'

type EmployeeTodayRecruitmentPageData = {
	activeEmployees: Employee[]
	today: TodayRecruitmentDetail | null
	/** 서버 시각 (신청 오픈 비교·클라 동기화용) */
	nowIso: string
}

/**
 * 사원 — 오늘의 모집공고.
 * 이 페이지는 쿠키를 읽지 않아 빌드 결과가 캐시될 수 있다.
 * connection()으로 요청마다 다시 그려, 자정 이후 지난 공고 집계·삭제와 오늘 공고 조회가 실행되게 한다.
 */
async function loadEmployeeTodayRecruitmentPage(): Promise<EmployeeTodayRecruitmentPageData> {
	await connection()

	const [employees, today] = await Promise.all([getEmployees(), getTodayRecruitmentDetail()])

	return {
		activeEmployees: employees.filter((employee) => employee.status === 'active'),
		today,
		nowIso: new Date().toISOString()
	}
}

export { loadEmployeeTodayRecruitmentPage }
export type { EmployeeTodayRecruitmentPageData }
