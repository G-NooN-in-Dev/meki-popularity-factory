import { and, asc, desc, eq, gte, inArray, lt } from 'drizzle-orm'

import { getDb } from '@/libs/db.server'
import { employees, recruitment, recruitmentMembers, recruitmentResults } from '@/libs/db/schema'
import { getKstDayRange } from '@/libs/kst-date'
import { isSeatedRecruitmentRole } from '@/libs/recruitment-constants'
import { buildSeatLayout, type SeatOccupant } from '@/libs/recruitment-seats'
import type { Recruitment, RecruitmentMemberWithEmployee, TodayRecruitmentDetail } from '@/libs/recruitment-types'

const recruitmentErrorBrand: unique symbol = Symbol('RecruitmentError')

type RecruitmentError = Error & { readonly [recruitmentErrorBrand]: true }

/** 화면에 그대로 보여줄 모집 규칙 실패. 예상 밖 오류와 구분한다. */
function recruitmentError(message: string): RecruitmentError {
	const error = new Error(message)
	error.name = 'RecruitmentError'

	return Object.assign(error, { [recruitmentErrorBrand]: true as const })
}

function isRecruitmentError(error: unknown): error is RecruitmentError {
	return error instanceof Error && recruitmentErrorBrand in error
}

/**
 * 공고 삭제 직전, 그 시점 최종 배치를 recruitment_results에 남긴다.
 * 같은 공고를 다시 집계해도 unique(recruitmentId, employeeId)로 중복 반영되지 않는다.
 */
async function settleRecruitment(recruitmentId: number): Promise<void> {
	const db = getDb()
	const [row] = await db
		.select({ startsAt: recruitment.startsAt })
		.from(recruitment)
		.where(eq(recruitment.id, recruitmentId))
		.limit(1)

	if (!row) {
		return
	}

	const members = await getRecruitmentMembers(recruitmentId)

	if (members.length === 0) {
		return
	}

	await db
		.insert(recruitmentResults)
		.values(
			members.map((member) => ({
				recruitmentId,
				employeeId: member.employeeId,
				role: member.role,
				startsAt: row.startsAt
			}))
		)
		.onConflictDoNothing({
			target: [recruitmentResults.recruitmentId, recruitmentResults.employeeId]
		})
}

/**
 * KST 오늘 0시보다 시작 시각이 이른 공고를 삭제한다.
 * 삭제 전에 최종 배치를 집계하고, 멤버 행은 recruitment FK onDelete cascade로 함께 지워진다.
 * 별도 스케줄러 없이, 공고를 읽거나 바꿀 때마다 실행해 자정 이후 지난 공고가 남지 않게 한다.
 */
async function deleteExpiredRecruitment(now: Date): Promise<void> {
	const db = getDb()
	const { start } = getKstDayRange(now)

	const expired = await db.select({ id: recruitment.id }).from(recruitment).where(lt(recruitment.startsAt, start))

	for (const row of expired) {
		await settleRecruitment(row.id)
	}

	if (expired.length === 0) {
		return
	}

	await db.delete(recruitment).where(
		inArray(
			recruitment.id,
			expired.map((row) => row.id)
		)
	)
}

/** startsAt 기준 금일(KST) 공고 1건 (최신) */
async function getTodayRecruitment(): Promise<Recruitment | null> {
	const now = new Date()
	await deleteExpiredRecruitment(now)

	const db = getDb()
	const { start, end } = getKstDayRange(now)

	const [row] = await db
		.select()
		.from(recruitment)
		.where(and(gte(recruitment.startsAt, start), lt(recruitment.startsAt, end)))
		.orderBy(desc(recruitment.createdAt))
		.limit(1)

	return row ?? null
}

/** 모집공고 멤버 목록 (seatOrder 순) */
async function getRecruitmentMembers(recruitmentId: number): Promise<RecruitmentMemberWithEmployee[]> {
	const db = getDb()

	const rows = await db
		.select({
			id: recruitmentMembers.id,
			recruitmentId: recruitmentMembers.recruitmentId,
			employeeId: recruitmentMembers.employeeId,
			role: recruitmentMembers.role,
			seatOrder: recruitmentMembers.seatOrder,
			createdAt: recruitmentMembers.createdAt,
			employeeName: employees.name
		})
		.from(recruitmentMembers)
		.innerJoin(employees, eq(employees.id, recruitmentMembers.employeeId))
		.where(eq(recruitmentMembers.recruitmentId, recruitmentId))
		.orderBy(asc(recruitmentMembers.seatOrder))

	return rows
}

/** 모집공고 멤버 목록을 본인원·예비로 분류 */
function splitMembers(members: RecruitmentMemberWithEmployee[]) {
	const seatedMembers = members.filter((member) => isSeatedRecruitmentRole(member.role))
	const waitlistedMembers = members.filter((member) => member.role === 'waitlisted')
	return { seatedMembers, waitlistedMembers }
}

/** 본인원·예비 멤버 목록을 좌석 채움 순으로 변환 */
function toSeatOccupants(members: RecruitmentMemberWithEmployee[]): SeatOccupant[] {
	return members
		.filter((member): member is RecruitmentMemberWithEmployee & { role: 'fixed' | 'applied' } =>
			isSeatedRecruitmentRole(member.role)
		)
		.map((member) => ({
			employeeId: member.employeeId,
			name: member.employeeName,
			role: member.role,
			seatOrder: member.seatOrder
		}))
}

/** 금일 공고 + 멤버 + 자리 배치. 없으면 null */
async function getTodayRecruitmentDetail(): Promise<TodayRecruitmentDetail | null> {
	const todayRecruitment = await getTodayRecruitment()

	if (!todayRecruitment) {
		return null
	}

	const members = await getRecruitmentMembers(todayRecruitment.id)
	const { seatedMembers, waitlistedMembers } = splitMembers(members)
	const fixedCount = seatedMembers.filter((member) => member.role === 'fixed').length
	const appliedCount = seatedMembers.filter((member) => member.role === 'applied').length

	return {
		recruitment: todayRecruitment,
		members,
		seatedMembers,
		waitlistedMembers,
		layout: buildSeatLayout(toSeatOccupants(seatedMembers), todayRecruitment.capacity),
		openSlots: Math.max(0, todayRecruitment.capacity - seatedMembers.length),
		fixedCount,
		appliedCount,
		waitlistedCount: waitlistedMembers.length
	}
}

/** 예비 seatOrder를 capacity, capacity+1, … 로 다시 맞춤 (예비 1번 = capacity) */
async function renumberWaitlist(recruitmentId: number, capacity: number) {
	const db = getDb()
	const members = await getRecruitmentMembers(recruitmentId)
	const waitlisted = members.filter((member) => member.role === 'waitlisted')

	// unique(seat_order) 충돌을 피하려고 임시로 큰 값으로 옮긴 뒤 목표 값으로 맞춤
	for (const [index, member] of waitlisted.entries()) {
		const tempOrder = 10_000 + index
		if (member.seatOrder !== tempOrder) {
			await db.update(recruitmentMembers).set({ seatOrder: tempOrder }).where(eq(recruitmentMembers.id, member.id))
		}
	}

	for (const [index, member] of waitlisted.entries()) {
		const targetOrder = capacity + index
		await db.update(recruitmentMembers).set({ seatOrder: targetOrder }).where(eq(recruitmentMembers.id, member.id))
	}
}

/** 본인원 seatOrder를 0..(n-1)으로 압축 (인원 축소 시 좌석 범위 맞춤) */
async function compactSeatedOrders(recruitmentId: number) {
	const db = getDb()
	const members = await getRecruitmentMembers(recruitmentId)
	const seated = members
		.filter((member) => isSeatedRecruitmentRole(member.role))
		.sort((a, b) => a.seatOrder - b.seatOrder)

	for (const [index, member] of seated.entries()) {
		const tempOrder = 20_000 + index
		if (member.seatOrder !== tempOrder) {
			await db.update(recruitmentMembers).set({ seatOrder: tempOrder }).where(eq(recruitmentMembers.id, member.id))
		}
	}

	for (const [index, member] of seated.entries()) {
		await db.update(recruitmentMembers).set({ seatOrder: index }).where(eq(recruitmentMembers.id, member.id))
	}
}

/** 빈 좌석이 있으면 예비 앞에서부터 본인원으로 승격 */
async function promoteWaitlistedIntoOpenSeats(recruitmentId: number, capacity: number) {
	const db = getDb()

	while (true) {
		const members = await getRecruitmentMembers(recruitmentId)
		const { seatedMembers, waitlistedMembers } = splitMembers(members)

		if (seatedMembers.length >= capacity || waitlistedMembers.length === 0) {
			break
		}

		const occupied = new Set(seatedMembers.map((member) => member.seatOrder))
		let nextSeatOrder = 0

		while (occupied.has(nextSeatOrder) && nextSeatOrder < capacity) {
			nextSeatOrder += 1
		}

		if (nextSeatOrder >= capacity) {
			break
		}

		const nextWaitlisted = [...waitlistedMembers].sort((a, b) => a.seatOrder - b.seatOrder)[0]

		if (!nextWaitlisted) {
			break
		}

		await db
			.update(recruitmentMembers)
			.set({
				role: 'applied',
				seatOrder: nextSeatOrder
			})
			.where(eq(recruitmentMembers.id, nextWaitlisted.id))
	}

	await renumberWaitlist(recruitmentId, capacity)
}

/** 금일(KST) 공고 행을 읽고, 없거나 오늘 공고가 아니면 에러 */
async function getEditableTodayRecruitmentRow(recruitmentId: number): Promise<Recruitment> {
	const now = new Date()
	await deleteExpiredRecruitment(now)

	const db = getDb()
	const [row] = await db.select().from(recruitment).where(eq(recruitment.id, recruitmentId)).limit(1)

	if (!row) {
		throw recruitmentError('모집공고를 찾을 수 없습니다.')
	}

	const { start, end } = getKstDayRange(now)

	if (row.startsAt < start || row.startsAt >= end) {
		throw recruitmentError('오늘의 모집공고만 수정·삭제할 수 있습니다.')
	}

	return row
}

export {
	compactSeatedOrders,
	deleteExpiredRecruitment,
	getEditableTodayRecruitmentRow,
	getRecruitmentMembers,
	getTodayRecruitment,
	getTodayRecruitmentDetail,
	isRecruitmentError,
	promoteWaitlistedIntoOpenSeats,
	recruitmentError,
	renumberWaitlist,
	settleRecruitment,
	splitMembers
}
export type { RecruitmentError }
