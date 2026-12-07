/** 모집인원 기본값. 클라·서버 공용 — `'use server'` 파일에 두지 말 것 */
const RECRUITMENT_CAPACITY = 8

const RECRUITMENT_CAPACITY_MIN = 1
const RECRUITMENT_CAPACITY_MAX = 8

/** 1명 단위 선택 (1~8) */
const RECRUITMENT_CAPACITY_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8] as const

type RecruitmentCapacityOption = (typeof RECRUITMENT_CAPACITY_OPTIONS)[number]

/** 자리 배치 가운데 라벨 */
const RECRUITMENT_CENTER_LABEL = '어블룸'

const RECRUITMENT_DESCRIPTION_MAX = 2000

/** 모집 멤버 역할 (스키마 `recruitment_member_role` 과 동일). DB 값은 fixed 유지 */
const RECRUITMENT_MEMBER_ROLES = ['fixed', 'applied', 'waitlisted'] as const

type RecruitmentMemberRole = (typeof RECRUITMENT_MEMBER_ROLES)[number]

const RECRUITMENT_MEMBER_ROLE_LABELS = {
	fixed: '우대',
	applied: '신청',
	waitlisted: '예비'
} as const satisfies Record<RecruitmentMemberRole, string>

function isValidRecruitmentCapacity(value: number): value is RecruitmentCapacityOption {
	return Number.isInteger(value) && value >= RECRUITMENT_CAPACITY_MIN && value <= RECRUITMENT_CAPACITY_MAX
}

/** 본인원(좌석에 앉는 역할) */
function isSeatedRecruitmentRole(role: RecruitmentMemberRole): boolean {
	return role === 'fixed' || role === 'applied'
}

/**
 * 예비번호 (1-based).
 * 정원(capacity)과 무관하게 예비 대기열에서의 순번이다.
 * 예: 정원 4명·5번째 신청자 → 예비 1번.
 */
function getWaitlistNumber(seatOrder: number, capacity: number, role: RecruitmentMemberRole): number | null {
	if (role !== 'waitlisted') {
		return null
	}

	return seatOrder - capacity + 1
}

export {
	getWaitlistNumber,
	isSeatedRecruitmentRole,
	isValidRecruitmentCapacity,
	RECRUITMENT_CAPACITY,
	RECRUITMENT_CAPACITY_MAX,
	RECRUITMENT_CAPACITY_MIN,
	RECRUITMENT_CAPACITY_OPTIONS,
	RECRUITMENT_CENTER_LABEL,
	RECRUITMENT_DESCRIPTION_MAX,
	RECRUITMENT_MEMBER_ROLE_LABELS,
	RECRUITMENT_MEMBER_ROLES
}
export type { RecruitmentCapacityOption, RecruitmentMemberRole }
