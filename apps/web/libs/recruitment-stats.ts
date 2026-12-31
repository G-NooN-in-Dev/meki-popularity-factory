import type { EmployeeStatus } from '@/libs/employee-constants'

/** 사원별 모집 최종 선정 집계 (클라·서버 공용 DTO) */
type EmployeeRecruitmentStats = {
	employeeId: number
	name: string
	status: EmployeeStatus
	listOrder: number
	/** 본인원(우대 포함) 최종 선정 횟수 */
	seatedCount: number
	/** 예비 최종 선정 횟수 */
	waitlistedCount: number
	/** 우대 최종 선정 횟수. 본인원 횟수에 포함된다 */
	preferredCount: number
}

/** 주간·월간 신청 TOP 항목. 신청 횟수는 최종 배치(본인원+예비) 기준 */
type RecruitmentApplyTopEntry = {
	rank: number
	employeeId: number
	name: string
	applyCount: number
}

export type { EmployeeRecruitmentStats, RecruitmentApplyTopEntry }
