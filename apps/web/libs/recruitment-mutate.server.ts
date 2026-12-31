import { and, eq, inArray } from 'drizzle-orm'

import { getDb } from '@/libs/db.server'
import { employees, recruitment, recruitmentMembers } from '@/libs/db/schema'
import { getKstDayRange } from '@/libs/kst-date'
import {
	isSeatedRecruitmentRole,
	isValidRecruitmentCapacity,
	RECRUITMENT_CAPACITY,
	RECRUITMENT_CAPACITY_MAX,
	RECRUITMENT_CAPACITY_MIN
} from '@/libs/recruitment-constants'
import {
	compactSeatedOrders,
	getEditableTodayRecruitmentRow,
	getRecruitmentMembers,
	getTodayRecruitment,
	promoteWaitlistedIntoOpenSeats,
	recruitmentError,
	renumberWaitlist,
	settleRecruitment
} from '@/libs/recruitment-query.server'
import type { Recruitment } from '@/libs/recruitment-types'

type CreateRecruitmentInput = {
	startsAt: Date
	opensAt: Date
	capacity?: number
	description: string
	/** 선택 순서 = 좌석 채움 순서. 우대는 관리자만 취소 */
	preferredEmployeeIds: number[]
}

type UpdateRecruitmentInput = {
	recruitmentId: number
	startsAt: Date
	opensAt: Date
	capacity: number
	description: string
	/** 최종 우대 멤버 목록 (선택 순서 = 좌석 채움 순서) */
	preferredEmployeeIds: number[]
}

/** 모집공고 생성 (금일 startsAt 공고가 이미 있으면 거부) */
async function createRecruitment(input: CreateRecruitmentInput): Promise<Recruitment> {
	const capacity = input.capacity ?? RECRUITMENT_CAPACITY

	if (!isValidRecruitmentCapacity(capacity)) {
		throw recruitmentError(
			`모집인원은 ${RECRUITMENT_CAPACITY_MIN}~${RECRUITMENT_CAPACITY_MAX}명(1명 단위)이어야 합니다.`
		)
	}

	if (input.preferredEmployeeIds.length > capacity) {
		throw recruitmentError(`우대 멤버는 모집인원(${capacity}명)을 넘을 수 없습니다.`)
	}

	const uniquePreferredIds = [...new Set(input.preferredEmployeeIds)]

	if (uniquePreferredIds.length !== input.preferredEmployeeIds.length) {
		throw recruitmentError('우대 멤버에 중복된 사원이 있습니다.')
	}

	const existing = await getTodayRecruitment()

	if (existing) {
		throw recruitmentError('오늘 이미 모집공고가 있습니다. 자정 이후에 다시 만들어 주세요.')
	}

	const db = getDb()

	if (uniquePreferredIds.length > 0) {
		const activeEmployees = await db
			.select({ id: employees.id })
			.from(employees)
			.where(and(inArray(employees.id, uniquePreferredIds), eq(employees.status, 'active')))

		if (activeEmployees.length !== uniquePreferredIds.length) {
			throw recruitmentError('우대 멤버는 재직 중인 사원만 선택할 수 있습니다.')
		}
	}

	const [row] = await db
		.insert(recruitment)
		.values({
			startsAt: input.startsAt,
			opensAt: input.opensAt,
			capacity,
			description: input.description
		})
		.returning()

	if (!row) {
		throw new Error('모집공고 생성 결과를 받지 못했습니다.')
	}

	if (uniquePreferredIds.length > 0) {
		await db.insert(recruitmentMembers).values(
			uniquePreferredIds.map((employeeId, index) => ({
				recruitmentId: row.id,
				employeeId,
				role: 'fixed' as const,
				seatOrder: index,
				cancelPasswordHash: null
			}))
		)
	}

	return row
}

/**
 * 금일 공고 수정 (시작·모집시간, 인원, 설명, 우대 멤버).
 * - 우대 목록에서 빠진 사원은 제거, 새로 들어온 사원은 빈 좌석에 우대로 추가한다.
 * - 신청·예비 인원은 유지하고, 빈 좌석은 예비를 앞에서부터 승격한다.
 */
async function updateRecruitment(input: UpdateRecruitmentInput): Promise<Recruitment> {
	const { capacity } = input

	if (!isValidRecruitmentCapacity(capacity)) {
		throw recruitmentError(
			`모집인원은 ${RECRUITMENT_CAPACITY_MIN}~${RECRUITMENT_CAPACITY_MAX}명(1명 단위)이어야 합니다.`
		)
	}

	if (input.preferredEmployeeIds.length > capacity) {
		throw recruitmentError(`우대 멤버는 모집인원(${capacity}명)을 넘을 수 없습니다.`)
	}

	const preferredIds = [...new Set(input.preferredEmployeeIds)]

	if (preferredIds.length !== input.preferredEmployeeIds.length) {
		throw recruitmentError('우대 멤버에 중복된 사원이 있습니다.')
	}

	const row = await getEditableTodayRecruitmentRow(input.recruitmentId)
	const { start, end } = getKstDayRange(new Date())

	if (input.startsAt < start || input.startsAt >= end) {
		throw recruitmentError('시작시간은 오늘 날짜여야 합니다.')
	}

	const db = getDb()
	const members = await getRecruitmentMembers(row.id)
	const currentFixed = members.filter((member) => member.role === 'fixed')
	const currentFixedIds = new Set(currentFixed.map((member) => member.employeeId))
	const preferredIdSet = new Set(preferredIds)
	const addedIds = preferredIds.filter((employeeId) => !currentFixedIds.has(employeeId))
	const removedFixed = currentFixed.filter((member) => !preferredIdSet.has(member.employeeId))

	// 이미 신청·예비로 들어온 사원은 우대로 바로 추가할 수 없음 (좌석·비밀번호 상태가 다름)
	const conflicted = members.find((member) => member.role !== 'fixed' && preferredIdSet.has(member.employeeId))

	if (conflicted) {
		throw recruitmentError(
			`'${conflicted.employeeName}' 님은 이미 신청 내역이 있어 우대 멤버로 추가할 수 없습니다. 먼저 취소해 주세요.`
		)
	}

	if (addedIds.length > 0) {
		const activeAdded = await db
			.select({ id: employees.id })
			.from(employees)
			.where(and(inArray(employees.id, addedIds), eq(employees.status, 'active')))

		if (activeAdded.length !== addedIds.length) {
			throw recruitmentError('우대 멤버는 재직 중인 사원만 선택할 수 있습니다.')
		}
	}

	const keptSeatedCount = members.filter(
		(member) => isSeatedRecruitmentRole(member.role) && !removedFixed.some((removed) => removed.id === member.id)
	).length

	if (keptSeatedCount + addedIds.length > capacity) {
		throw recruitmentError(
			`이미 배치된 인원이 많아 모집인원을 ${capacity}명으로 줄일 수 없습니다. 먼저 인원을 취소해 주세요.`
		)
	}

	if (removedFixed.length > 0) {
		await db.delete(recruitmentMembers).where(
			inArray(
				recruitmentMembers.id,
				removedFixed.map((member) => member.id)
			)
		)
	}

	const [updated] = await db
		.update(recruitment)
		.set({
			startsAt: input.startsAt,
			opensAt: input.opensAt,
			capacity,
			description: input.description
		})
		.where(eq(recruitment.id, row.id))
		.returning()

	if (!updated) {
		throw new Error('모집공고 수정 결과를 받지 못했습니다.')
	}

	// 좌석을 0..(n-1)로 압축하고 예비를 새 정원 기준으로 재번호 → 신규 우대가 들어갈 자리 확보
	await compactSeatedOrders(row.id)
	await renumberWaitlist(row.id, capacity)

	if (addedIds.length > 0) {
		await db.insert(recruitmentMembers).values(
			addedIds.map((employeeId, index) => ({
				recruitmentId: row.id,
				employeeId,
				role: 'fixed' as const,
				seatOrder: keptSeatedCount + index,
				cancelPasswordHash: null
			}))
		)
	}

	await promoteWaitlistedIntoOpenSeats(row.id, capacity)

	return updated
}

/** 금일 공고 삭제. 최종 배치를 집계한 뒤 지우며, 멤버는 FK cascade로 함께 삭제된다. */
async function deleteRecruitment(recruitmentId: number): Promise<void> {
	const row = await getEditableTodayRecruitmentRow(recruitmentId)
	const db = getDb()

	await settleRecruitment(row.id)
	await db.delete(recruitment).where(eq(recruitment.id, row.id))
}

export { createRecruitment, deleteRecruitment, updateRecruitment }
export type { CreateRecruitmentInput, UpdateRecruitmentInput }
