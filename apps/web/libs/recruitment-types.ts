import type { RecruitmentMemberRole } from '@/libs/recruitment-constants'
import type { SeatLayout } from '@/libs/recruitment-seats'

/** 모집공고 행. 스키마 `recruitment` 와 동일 형태 */
type Recruitment = {
	id: number
	startsAt: Date
	opensAt: Date
	capacity: number
	description: string
	createdAt: Date
}

/** 모집 멤버 행. 스키마 `recruitment_members` 와 동일 형태 */
type RecruitmentMember = {
	id: number
	recruitmentId: number
	employeeId: number
	role: RecruitmentMemberRole
	seatOrder: number
	cancelPasswordHash: string | null
	createdAt: Date
}

/** 클라 노출용 — 취소 비밀번호 해시 제외 */
type RecruitmentMemberWithEmployee = {
	id: number
	recruitmentId: number
	employeeId: number
	role: RecruitmentMemberRole
	seatOrder: number
	createdAt: Date
	employeeName: string
}

type TodayRecruitmentDetail = {
	recruitment: Recruitment
	members: RecruitmentMemberWithEmployee[]
	seatedMembers: RecruitmentMemberWithEmployee[]
	waitlistedMembers: RecruitmentMemberWithEmployee[]
	layout: SeatLayout
	/** 본인원 남은 자리 */
	openSlots: number
	fixedCount: number
	appliedCount: number
	waitlistedCount: number
}

export type { Recruitment, RecruitmentMember, RecruitmentMemberWithEmployee, TodayRecruitmentDetail }
