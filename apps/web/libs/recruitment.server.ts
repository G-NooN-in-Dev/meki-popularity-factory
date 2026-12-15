import { and, asc, desc, eq, gte, inArray, lt } from 'drizzle-orm'

import { getCancelPasswordError } from '@/libs/cancel-password'
import { hashCancelPassword, verifyCancelPassword } from '@/libs/cancel-password.server'
import { getDb } from '@/libs/db.server'
import { employees, recruitment, recruitmentMembers } from '@/libs/db/schema'
import { getKstDayRange } from '@/libs/kst-date'
import {
	getWaitlistNumber,
	isSeatedRecruitmentRole,
	isValidRecruitmentCapacity,
	RECRUITMENT_CAPACITY,
	RECRUITMENT_CAPACITY_MAX,
	RECRUITMENT_CAPACITY_MIN,
	type RecruitmentMemberRole
} from '@/libs/recruitment-constants'
import { buildSeatLayout, type SeatLayout, type SeatOccupant } from '@/libs/recruitment-seats'

type Recruitment = typeof recruitment.$inferSelect
type RecruitmentMember = typeof recruitmentMembers.$inferSelect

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

type UpdateRecruitmentCapacityInput = {
	recruitmentId: number
	capacity: number
}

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
 * KST 오늘 0시보다 시작 시각이 이른 공고를 삭제한다.
 * 멤버 행은 recruitment FK onDelete cascade로 함께 지워진다.
 * 별도 스케줄러 없이, 공고를 읽거나 바꿀 때마다 실행해 자정 이후 지난 공고가 남지 않게 한다.
 */
async function deleteExpiredRecruitment(now: Date): Promise<void> {
	const db = getDb()
	const { start } = getKstDayRange(now)

	await db.delete(recruitment).where(lt(recruitment.startsAt, start))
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
	const recruitment = await getTodayRecruitment()

	if (!recruitment) {
		return null
	}

	const members = await getRecruitmentMembers(recruitment.id)
	const { seatedMembers, waitlistedMembers } = splitMembers(members)
	const fixedCount = seatedMembers.filter((member) => member.role === 'fixed').length
	const appliedCount = seatedMembers.filter((member) => member.role === 'applied').length

	return {
		recruitment,
		members,
		seatedMembers,
		waitlistedMembers,
		layout: buildSeatLayout(toSeatOccupants(seatedMembers), recruitment.capacity),
		openSlots: Math.max(0, recruitment.capacity - seatedMembers.length),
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

/** 금일 공고 삭제 (멤버는 FK cascade로 함께 삭제) */
async function deleteRecruitment(recruitmentId: number): Promise<void> {
	const row = await getEditableTodayRecruitmentRow(recruitmentId)
	const db = getDb()

	await db.delete(recruitment).where(eq(recruitment.id, row.id))
}

/** 생성된 금일 공고의 모집인원 변경 */
async function updateRecruitmentCapacity(input: UpdateRecruitmentCapacityInput): Promise<Recruitment> {
	if (!isValidRecruitmentCapacity(input.capacity)) {
		throw recruitmentError(
			`모집인원은 ${RECRUITMENT_CAPACITY_MIN}~${RECRUITMENT_CAPACITY_MAX}명(1명 단위)이어야 합니다.`
		)
	}

	const db = getDb()
	const now = new Date()
	await deleteExpiredRecruitment(now)

	const [row] = await db.select().from(recruitment).where(eq(recruitment.id, input.recruitmentId)).limit(1)

	if (!row) {
		throw recruitmentError('모집공고를 찾을 수 없습니다.')
	}

	const { start, end } = getKstDayRange(now)

	if (row.startsAt < start || row.startsAt >= end) {
		throw recruitmentError('오늘의 모집공고만 인원을 변경할 수 있습니다.')
	}

	if (row.capacity === input.capacity) {
		return row
	}

	const members = await getRecruitmentMembers(row.id)
	const { seatedMembers } = splitMembers(members)
	const fixedCount = seatedMembers.filter((member) => member.role === 'fixed').length

	if (input.capacity < fixedCount) {
		throw recruitmentError(`우대 멤버(${fixedCount}명)보다 적은 모집인원으로 줄일 수 없습니다.`)
	}

	if (input.capacity < seatedMembers.length) {
		throw recruitmentError(`이미 배치된 본인원(${seatedMembers.length}명)보다 적은 모집인원으로 줄일 수 없습니다.`)
	}

	const [updated] = await db
		.update(recruitment)
		.set({ capacity: input.capacity })
		.where(eq(recruitment.id, row.id))
		.returning()

	if (!updated) {
		throw new Error('모집인원 변경 결과를 받지 못했습니다.')
	}

	// 축소 시 좌석 번호가 새 정원을 넘지 않도록 압축한 뒤, 빈 자리는 예비 승격
	await compactSeatedOrders(row.id)
	await promoteWaitlistedIntoOpenSeats(row.id, input.capacity)

	return updated
}

function assertTodayOpenRecruitment(recruitment: Recruitment, now: Date) {
	const { start, end } = getKstDayRange(now)

	if (recruitment.startsAt < start || recruitment.startsAt >= end) {
		throw recruitmentError('오늘의 모집공고가 아닙니다.')
	}

	if (now < recruitment.opensAt) {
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

type WithdrawCoreOptions = {
	recruitmentId: number
	employeeId: number
	/** true면 비밀번호 없이 강제 취소 (관리자) */
	asAdmin?: boolean
	cancelPassword?: string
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

/** 사원 취소 — 우대·신청·예비. 취소 비밀번호 필요 */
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

export {
	adminWithdrawFromRecruitment,
	applyToRecruitment,
	createRecruitment,
	deleteRecruitment,
	getTodayRecruitment,
	getTodayRecruitmentDetail,
	isRecruitmentError,
	updateRecruitment,
	updateRecruitmentCapacity,
	verifyRecruitmentCancelPassword,
	withdrawFromRecruitment
}
export type {
	AdminWithdrawFromRecruitmentInput,
	ApplyToRecruitmentInput,
	ApplyToRecruitmentResult,
	CreateRecruitmentInput,
	Recruitment,
	RecruitmentError,
	RecruitmentMember,
	RecruitmentMemberWithEmployee,
	TodayRecruitmentDetail,
	UpdateRecruitmentCapacityInput,
	UpdateRecruitmentInput,
	VerifyRecruitmentCancelPasswordInput,
	WithdrawFromRecruitmentInput,
	WithdrawFromRecruitmentResult
}
