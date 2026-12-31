/**
 * 모집 도메인 서버 API 배럴.
 * 구현: query(조회·좌석 유지·만료 집계) / mutate(생성·수정·삭제) / membership(신청·취소).
 */
export type {
	AdminWithdrawFromRecruitmentInput,
	ApplyToRecruitmentInput,
	ApplyToRecruitmentResult,
	VerifyRecruitmentCancelPasswordInput,
	WithdrawFromRecruitmentInput,
	WithdrawFromRecruitmentResult
} from '@/libs/recruitment-membership.server'
export {
	adminWithdrawFromRecruitment,
	applyToRecruitment,
	verifyRecruitmentCancelPassword,
	withdrawFromRecruitment
} from '@/libs/recruitment-membership.server'
export type { CreateRecruitmentInput, UpdateRecruitmentInput } from '@/libs/recruitment-mutate.server'
export { createRecruitment, deleteRecruitment, updateRecruitment } from '@/libs/recruitment-mutate.server'
export type { RecruitmentError } from '@/libs/recruitment-query.server'
export {
	deleteExpiredRecruitment,
	getTodayRecruitmentDetail,
	isRecruitmentError
} from '@/libs/recruitment-query.server'
export type {
	Recruitment,
	RecruitmentMember,
	RecruitmentMemberWithEmployee,
	TodayRecruitmentDetail
} from '@/libs/recruitment-types'
