/** 사원 ★ 티어 범위 (0~4). 클라·서버 공용 — `'use server'` 파일에 두지 말 것 */
const EMPLOYEE_STAR_MIN = 0
const EMPLOYEE_STAR_MAX = 4

/** ★ 티어(1~4)별 인기도 달성 기준. 0은 미달 */
const EMPLOYEE_STAR_THRESHOLDS = [
	{ star: 1, popularity: 1000 },
	{ star: 2, popularity: 2000 },
	{ star: 3, popularity: 5000 },
	{ star: 4, popularity: 10000 }
] as const

const EMPLOYEE_NAME_MAX = 255
const EMPLOYEE_NOTE_MAX = 500
const EMPLOYEE_STATUS_REASON_MAX = 500

/** 사원 상태 (스키마 `employee_status` 와 동일) */
const EMPLOYEE_STATUSES = ['active', 'absent', 'retired'] as const

type EmployeeStatus = (typeof EMPLOYEE_STATUSES)[number]

const EMPLOYEE_STATUS_LABELS = {
	active: '재직',
	absent: '휴직',
	retired: '퇴직'
} as const satisfies Record<EmployeeStatus, string>

/** 휴직·퇴직일 때만 사유가 의미가 있음 */
function isEmployeeStatusWithReason(status: EmployeeStatus): boolean {
	return status === 'absent' || status === 'retired'
}

const EMPLOYEE_STAR_OPTIONS = Array.from(
	{ length: EMPLOYEE_STAR_MAX - EMPLOYEE_STAR_MIN + 1 },
	(_, index) => EMPLOYEE_STAR_MIN + index
)

/** 셀렉트용 ★ 라벨 (0 = 없음) */
function formatStarLabel(star: number) {
	return star === 0 ? '없음' : '⭐'.repeat(star)
}

export {
	EMPLOYEE_NAME_MAX,
	EMPLOYEE_NOTE_MAX,
	EMPLOYEE_STAR_MAX,
	EMPLOYEE_STAR_MIN,
	EMPLOYEE_STAR_OPTIONS,
	EMPLOYEE_STAR_THRESHOLDS,
	EMPLOYEE_STATUS_LABELS,
	EMPLOYEE_STATUS_REASON_MAX,
	EMPLOYEE_STATUSES,
	formatStarLabel,
	isEmployeeStatusWithReason
}
export type { EmployeeStatus }
