import { and, eq } from 'drizzle-orm'

import { getCancelPasswordError } from '@/libs/cancel-password'
import { hashCancelPassword, verifyCancelPassword } from '@/libs/cancel-password.server'
import { getDb } from '@/libs/db.server'
import { employees, recruitment, recruitmentMembers } from '@/libs/db/schema'
import { getKstDayRange } from '@/libs/kst-date'
import { getWaitlistNumber, isSeatedRecruitmentRole, type RecruitmentMemberRole } from '@/libs/recruitment-constants'
import {
	deleteExpiredRecruitment,
	getRecruitmentMembers,
	isRecruitmentError,
	recruitmentError,
	renumberWaitlist,
	splitMembers
} from '@/libs/recruitment-query.server'
import type { Recruitment, RecruitmentMember } from '@/libs/recruitment-types'

type ApplyToRecruitmentInput = {
	recruitmentId: number
	employeeId: number
	cancelPassword: string
}

type ApplyToRecruitmentResult = {
	member: RecruitmentMember
	kind: 'applied' | 'waitlisted'
	/** 예비일 때 1-based 예비번호 */
	waitlistNumber: number | null
}

type WithdrawFromRecruitmentInput = {
	recruitmentId: number
	employeeId: number
	/** 사원 취소 시 필수 */
	cancelPassword: string
}

/** 취소 전 비밀번호만 검증 (실제 취소는 하지 않음) */
type VerifyRecruitmentCancelPasswordInput = {
	recruitmentId: number
	employeeId: number
	cancelPassword: string
}

type AdminWithdrawFromRecruitmentInput = {
	recruitmentId: number
	employeeId: number
}

type WithdrawFromRecruitmentResult = {
	withdrawnRole: RecruitmentMemberRole
	/** 취소된 사원 이름 */
	withdrawnEmployeeName: string
	/** 예비에서 본인원으로 승격된 사원 이름 (없으면 null) */
	promotedEmployeeName: string | null
}

type WithdrawCoreOptions = {
	recruitmentId: number
	employeeId: number
	/** true면 비밀번호 없이 강제 취소 (관리자) */
	asAdmin?: boolean
	cancelPassword?: string
}

function assertTodayOpenRecruitment(row: Recruitment, now: Date) {
	const { start, end } = getKstDayRange(now)

	if (row.startsAt < start || row.startsAt >= end) {
		throw recruitmentError('오늘의 모집공고가 아닙니다.')
	}

	if (now < row.opensAt) {
		throw recruitmentError('아직 모집 시간이 되지 않았습니다.')
	}
}

/** 실시간 신청 — 자리 있으면 본인원, 없으면 예비번호 */
async function applyToRecruitment(input: ApplyToRecruitmentInput): Promise<ApplyToRecruitmentResult> {
	const passwordError = getCancelPasswordError(input.cancelPassword)

	if (passwordError) {
		throw recruitmentError(passwordError)
	}

	const db = getDb()
	const now = new Date()
	await deleteExpiredRecruitment(now)

	const [row] = await db.select().from(recruitment).where(eq(recruitment.id, input.recruitmentId)).limit(1)

	if (!row) {
		throw recruitmentError('모집공고를 찾을 수 없습니다.')
	}

	assertTodayOpenRecruitment(row, now)

	const [employee] = await db
		.select()
		.from(employees)
		.where(and(eq(employees.id, input.employeeId), eq(employees.status, 'active')))
		.limit(1)

	if (!employee) {
		throw recruitmentError('재직 중인 사원만 신청할 수 있습니다.')
	}

	const members = await getRecruitmentMembers(row.id)

	if (members.some((member) => member.employeeId === input.employeeId)) {
		throw recruitmentError('이미 신청·배치된 사원입니다.')
	}

	const cancelPasswordHash = hashCancelPassword(input.cancelPassword)
	const { seatedMembers, waitlistedMembers } = splitMembers(members)
	const hasOpenSeat = seatedMembers.length < row.capacity

	try {
		if (hasOpenSeat) {
			const occupied = new Set(seatedMembers.map((member) => member.seatOrder))
			let nextSeatOrder = 0

			while (occupied.has(nextSeatOrder) && nextSeatOrder < row.capacity) {
				nextSeatOrder += 1
			}

			const [member] = await db
				.insert(recruitmentMembers)
				.values({
					recruitmentId: row.id,
					employeeId: input.employeeId,
					role: 'applied',
					seatOrder: nextSeatOrder,
					cancelPasswordHash
				})
				.returning()

			if (!member) {
				throw new Error('신청 결과를 받지 못했습니다.')
			}

			return { member, kind: 'applied', waitlistNumber: null }
		}

		// 정원 마감 → 예비. 첫 예비는 capacity (예비 1번), 이후 +1
		const nextWaitlistOrder =
			waitlistedMembers.length === 0
				? row.capacity
				: Math.max(...waitlistedMembers.map((member) => member.seatOrder)) + 1

		const [member] = await db
			.insert(recruitmentMembers)
			.values({
				recruitmentId: row.id,
				employeeId: input.employeeId,
				role: 'waitlisted',
				seatOrder: nextWaitlistOrder,
				cancelPasswordHash
			})
			.returning()

		if (!member) {
			throw new Error('예비 신청 결과를 받지 못했습니다.')
		}

		return {
			member,
			kind: 'waitlisted',
			waitlistNumber: getWaitlistNumber(member.seatOrder, row.capacity, 'waitlisted')
		}
	} catch (error) {
		if (isRecruitmentError(error)) {
			throw error
		}

		// 동시 신청으로 unique 충돌 시
		throw recruitmentError('다른 신청이 먼저 처리되었습니다. 다시 시도해 주세요.')
	}
}

/** 우대·신청·예비 취소 공통. 본인원 이탈 시 예비 1번 승격 */
async function withdrawMemberCore(options: WithdrawCoreOptions): Promise<WithdrawFromRecruitmentResult> {
	const db = getDb()
	const now = new Date()
	await deleteExpiredRecruitment(now)

	const [row] = await db.select().from(recruitment).where(eq(recruitment.id, options.recruitmentId)).limit(1)

	if (!row) {
		throw recruitmentError('모집공고를 찾을 수 없습니다.')
	}

	const { start, end } = getKstDayRange(now)

	if (row.startsAt < start || row.startsAt >= end) {
		throw recruitmentError('오늘의 모집공고가 아닙니다.')
	}

	const [targetRow] = await db
		.select({
			id: recruitmentMembers.id,
			role: recruitmentMembers.role,
			seatOrder: recruitmentMembers.seatOrder,
			cancelPasswordHash: recruitmentMembers.cancelPasswordHash,
			employeeName: employees.name
		})
		.from(recruitmentMembers)
		.innerJoin(employees, eq(employees.id, recruitmentMembers.employeeId))
		.where(and(eq(recruitmentMembers.recruitmentId, row.id), eq(recruitmentMembers.employeeId, options.employeeId)))
		.limit(1)

	if (!targetRow) {
		throw recruitmentError('해당 사원의 신청·배치 내역이 없습니다.')
	}

	if (!options.asAdmin) {
		if (targetRow.role === 'fixed') {
			throw recruitmentError('우대 멤버는 관리자가 직접 취소해야 합니다.')
		}

		const password = options.cancelPassword ?? ''
		const passwordError = getCancelPasswordError(password)

		if (passwordError) {
			throw recruitmentError(passwordError)
		}

		if (!verifyCancelPassword(password, targetRow.cancelPasswordHash)) {
			throw recruitmentError('취소 비밀번호가 올바르지 않습니다.')
		}
	}

	const freedSeatOrder = targetRow.seatOrder
	const wasSeated = isSeatedRecruitmentRole(targetRow.role)

	await db.delete(recruitmentMembers).where(eq(recruitmentMembers.id, targetRow.id))

	let promotedEmployeeName: string | null = null

	if (wasSeated) {
		const remaining = await getRecruitmentMembers(row.id)
		const nextWaitlisted = remaining
			.filter((member) => member.role === 'waitlisted')
			.sort((a, b) => a.seatOrder - b.seatOrder)[0]

		if (nextWaitlisted) {
			await db
				.update(recruitmentMembers)
				.set({
					role: 'applied',
					seatOrder: freedSeatOrder
				})
				.where(eq(recruitmentMembers.id, nextWaitlisted.id))

			promotedEmployeeName = nextWaitlisted.employeeName
		}
	}

	await renumberWaitlist(row.id, row.capacity)

	return {
		withdrawnRole: targetRow.role,
		withdrawnEmployeeName: targetRow.employeeName,
		promotedEmployeeName
	}
}

/**
 * 사원 취소 전 비밀번호 검증만 수행.
 * 우대 멤버·미신청·틀린 비밀번호는 RecruitmentError.
 */
async function verifyRecruitmentCancelPassword(input: VerifyRecruitmentCancelPasswordInput): Promise<void> {
	const db = getDb()
	const now = new Date()
	await deleteExpiredRecruitment(now)

	const [row] = await db.select().from(recruitment).where(eq(recruitment.id, input.recruitmentId)).limit(1)

	if (!row) {
		throw recruitmentError('모집공고를 찾을 수 없습니다.')
	}

	const { start, end } = getKstDayRange(now)

	if (row.startsAt < start || row.startsAt >= end) {
		throw recruitmentError('오늘의 모집공고가 아닙니다.')
	}

	const [targetRow] = await db
		.select({
			role: recruitmentMembers.role,
			cancelPasswordHash: recruitmentMembers.cancelPasswordHash
		})
		.from(recruitmentMembers)
		.where(and(eq(recruitmentMembers.recruitmentId, row.id), eq(recruitmentMembers.employeeId, input.employeeId)))
		.limit(1)

	if (!targetRow) {
		throw recruitmentError('해당 사원의 신청·배치 내역이 없습니다.')
	}

	if (targetRow.role === 'fixed') {
		throw recruitmentError('우대 멤버는 관리자가 직접 취소해야 합니다.')
	}

	const passwordError = getCancelPasswordError(input.cancelPassword)

	if (passwordError) {
		throw recruitmentError(passwordError)
	}

	if (!verifyCancelPassword(input.cancelPassword, targetRow.cancelPasswordHash)) {
		throw recruitmentError('취소 비밀번호가 올바르지 않습니다.')
	}
}

/** 사원 취소 — 신청·예비만 (우대는 관리자 전용). 취소 비밀번호 필요 */
async function withdrawFromRecruitment(input: WithdrawFromRecruitmentInput): Promise<WithdrawFromRecruitmentResult> {
	return withdrawMemberCore({
		recruitmentId: input.recruitmentId,
		employeeId: input.employeeId,
		cancelPassword: input.cancelPassword
	})
}

/** 관리자 강제 취소 — 비밀번호 없이 특정 인원 제거 */
async function adminWithdrawFromRecruitment(
	input: AdminWithdrawFromRecruitmentInput
): Promise<WithdrawFromRecruitmentResult> {
	return withdrawMemberCore({
		recruitmentId: input.recruitmentId,
		employeeId: input.employeeId,
		asAdmin: true
	})
}

export { adminWithdrawFromRecruitment, applyToRecruitment, verifyRecruitmentCancelPassword, withdrawFromRecruitment }
export type {
	AdminWithdrawFromRecruitmentInput,
	ApplyToRecruitmentInput,
	ApplyToRecruitmentResult,
	VerifyRecruitmentCancelPasswordInput,
	WithdrawFromRecruitmentInput,
	WithdrawFromRecruitmentResult
}
