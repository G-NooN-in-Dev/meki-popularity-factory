'use server'

import { revalidatePath } from 'next/cache'

import { isAdminAuthenticated } from '@/libs/admin-auth.server'
import { parseKstDateTimeLocal } from '@/libs/kst-date'
import {
	adminWithdrawFromRecruitment,
	createRecruitment,
	deleteRecruitment,
	isRecruitmentError,
	updateRecruitment,
	updateRecruitmentCapacity
} from '@/libs/recruitment.server'
import {
	isValidRecruitmentCapacity,
	RECRUITMENT_CAPACITY,
	RECRUITMENT_CAPACITY_MAX,
	RECRUITMENT_CAPACITY_MIN,
	RECRUITMENT_DESCRIPTION_MAX
} from '@/libs/recruitment-constants'

type CreateRecruitmentField = 'startsAt' | 'opensAt' | 'capacity' | 'preferredMembers' | 'description'

type CreateRecruitmentState = {
	error: string | null
	field: CreateRecruitmentField | null
	ok: boolean
	message: string | null
}

type UpdateCapacityField = 'capacity'

type UpdateCapacityState = {
	error: string | null
	field: UpdateCapacityField | null
	ok: boolean
	message: string | null
}

type AdminWithdrawField = 'employeeId'

type AdminWithdrawState = {
	error: string | null
	field: AdminWithdrawField | null
	ok: boolean
	message: string | null
}

function parsePreferredEmployeeIds(formData: FormData): number[] | null {
	const rawIds = formData.getAll('preferredMemberIds')
	const ids: number[] = []

	for (const raw of rawIds) {
		if (typeof raw !== 'string' || raw.length === 0) {
			return null
		}

		const id = Number(raw)

		if (!Number.isInteger(id) || id <= 0) {
			return null
		}

		ids.push(id)
	}

	return ids
}

function parseCapacity(raw: FormDataEntryValue | null): number | null {
	if (typeof raw !== 'string' || raw.length === 0) {
		return null
	}

	const capacity = Number(raw)

	if (!Number.isInteger(capacity) || !isValidRecruitmentCapacity(capacity)) {
		return null
	}

	return capacity
}

function revalidateRecruitmentPaths() {
	revalidatePath('/admin/recruitment')
	revalidatePath('/admin')
	revalidatePath('/employee')
}

const capacityRangeLabel = `${RECRUITMENT_CAPACITY_MIN}~${RECRUITMENT_CAPACITY_MAX}명(1명 단위)`

type RecruitmentFormValues = {
	startsAt: Date
	opensAt: Date
	capacity: number
	description: string
	preferredEmployeeIds: number[]
}

/** 생성·수정 공통 폼 파싱. 실패 시 상태 객체, 성공 시 값 반환 */
function parseRecruitmentForm(
	formData: FormData
): { ok: true; values: RecruitmentFormValues } | { ok: false; state: CreateRecruitmentState } {
	const fail = (error: string, field: CreateRecruitmentField | null = null) => ({
		ok: false as const,
		state: { error, field, message: null, ok: false } satisfies CreateRecruitmentState
	})

	const startsAtRaw = formData.get('startsAt')
	const opensAtRaw = formData.get('opensAt')
	const descriptionRaw = formData.get('description')
	const capacity = parseCapacity(formData.get('capacity')) ?? RECRUITMENT_CAPACITY

	if (!isValidRecruitmentCapacity(capacity)) {
		return fail(`모집인원은 ${capacityRangeLabel}이어야 합니다.`, 'capacity')
	}

	if (typeof startsAtRaw !== 'string' || startsAtRaw.length === 0) {
		return fail('시작시간을 입력해 주세요.', 'startsAt')
	}

	const startsAt = parseKstDateTimeLocal(startsAtRaw)

	if (!startsAt) {
		return fail('시작시간 형식이 올바르지 않습니다.', 'startsAt')
	}

	if (typeof opensAtRaw !== 'string' || opensAtRaw.length === 0) {
		return fail('모집시간을 입력해 주세요.', 'opensAt')
	}

	const opensAt = parseKstDateTimeLocal(opensAtRaw)

	if (!opensAt) {
		return fail('모집시간 형식이 올바르지 않습니다.', 'opensAt')
	}

	const preferredEmployeeIds = parsePreferredEmployeeIds(formData)

	if (preferredEmployeeIds === null) {
		return fail('우대 멤버 선택이 올바르지 않습니다.', 'preferredMembers')
	}

	if (preferredEmployeeIds.length > capacity) {
		return fail(`우대 멤버는 최대 ${capacity}명까지 선택할 수 있습니다.`, 'preferredMembers')
	}

	if (typeof descriptionRaw !== 'string') {
		return fail('설명 형식이 올바르지 않습니다.', 'description')
	}

	const description = descriptionRaw.trim()

	if (description.length > RECRUITMENT_DESCRIPTION_MAX) {
		return fail(`설명은 ${RECRUITMENT_DESCRIPTION_MAX.toLocaleString('ko-KR')}자 이하여야 합니다.`, 'description')
	}

	return { ok: true, values: { startsAt, opensAt, capacity, description, preferredEmployeeIds } }
}

function parsePositiveId(raw: FormDataEntryValue | null): number | null {
	if (typeof raw !== 'string' || raw.length === 0) {
		return null
	}

	const id = Number(raw)

	return Number.isInteger(id) && id > 0 ? id : null
}

/** 모집공고 생성 */
async function createRecruitmentAction(
	_prevState: CreateRecruitmentState,
	formData: FormData
): Promise<CreateRecruitmentState> {
	const authenticated = await isAdminAuthenticated()

	if (!authenticated) {
		return { error: '로그인이 필요합니다.', field: null, message: null, ok: false }
	}

	const parsed = parseRecruitmentForm(formData)

	if (!parsed.ok) {
		return parsed.state
	}

	try {
		await createRecruitment(parsed.values)
	} catch (error) {
		if (isRecruitmentError(error)) {
			return { error: error.message, field: null, message: null, ok: false }
		}

		return {
			error: '모집공고 생성에 실패했습니다. 잠시 후 다시 시도해 주세요.',
			field: null,
			message: null,
			ok: false
		}
	}

	revalidateRecruitmentPaths()

	return {
		error: null,
		field: null,
		message: '모집공고가 생성되었습니다.',
		ok: true
	}
}

/** 금일 모집공고 수정 */
async function updateRecruitmentAction(
	_prevState: CreateRecruitmentState,
	formData: FormData
): Promise<CreateRecruitmentState> {
	const authenticated = await isAdminAuthenticated()

	if (!authenticated) {
		return { error: '로그인이 필요합니다.', field: null, message: null, ok: false }
	}

	const recruitmentId = parsePositiveId(formData.get('recruitmentId'))

	if (recruitmentId === null) {
		return { error: '모집공고를 찾을 수 없습니다.', field: null, message: null, ok: false }
	}

	const parsed = parseRecruitmentForm(formData)

	if (!parsed.ok) {
		return parsed.state
	}

	try {
		await updateRecruitment({ recruitmentId, ...parsed.values })
	} catch (error) {
		if (isRecruitmentError(error)) {
			return { error: error.message, field: null, message: null, ok: false }
		}

		return {
			error: '모집공고 수정에 실패했습니다. 잠시 후 다시 시도해 주세요.',
			field: null,
			message: null,
			ok: false
		}
	}

	revalidateRecruitmentPaths()

	return {
		error: null,
		field: null,
		message: '모집공고가 수정되었습니다.',
		ok: true
	}
}

/** 금일 모집공고 삭제 */
async function deleteRecruitmentAction(
	_prevState: CreateRecruitmentState,
	formData: FormData
): Promise<CreateRecruitmentState> {
	const authenticated = await isAdminAuthenticated()

	if (!authenticated) {
		return { error: '로그인이 필요합니다.', field: null, message: null, ok: false }
	}

	const recruitmentId = parsePositiveId(formData.get('recruitmentId'))

	if (recruitmentId === null) {
		return { error: '모집공고를 찾을 수 없습니다.', field: null, message: null, ok: false }
	}

	try {
		await deleteRecruitment(recruitmentId)
	} catch (error) {
		if (isRecruitmentError(error)) {
			return { error: error.message, field: null, message: null, ok: false }
		}

		return {
			error: '모집공고 삭제에 실패했습니다. 잠시 후 다시 시도해 주세요.',
			field: null,
			message: null,
			ok: false
		}
	}

	revalidateRecruitmentPaths()

	return {
		error: null,
		field: null,
		message: '모집공고가 삭제되었습니다.',
		ok: true
	}
}

/** 금일 공고 모집인원 변경 */
async function updateRecruitmentCapacityAction(
	_prevState: UpdateCapacityState,
	formData: FormData
): Promise<UpdateCapacityState> {
	const authenticated = await isAdminAuthenticated()

	if (!authenticated) {
		return { error: '로그인이 필요합니다.', field: null, message: null, ok: false }
	}

	const recruitmentIdRaw = formData.get('recruitmentId')
	const capacity = parseCapacity(formData.get('capacity'))

	if (typeof recruitmentIdRaw !== 'string' || recruitmentIdRaw.length === 0) {
		return { error: '모집공고를 찾을 수 없습니다.', field: null, message: null, ok: false }
	}

	const recruitmentId = Number(recruitmentIdRaw)

	if (!Number.isInteger(recruitmentId) || recruitmentId <= 0) {
		return { error: '모집공고를 찾을 수 없습니다.', field: null, message: null, ok: false }
	}

	if (capacity === null) {
		return {
			error: `모집인원은 ${capacityRangeLabel}이어야 합니다.`,
			field: 'capacity',
			message: null,
			ok: false
		}
	}

	try {
		await updateRecruitmentCapacity({ recruitmentId, capacity })
	} catch (error) {
		if (isRecruitmentError(error)) {
			return { error: error.message, field: 'capacity', message: null, ok: false }
		}

		return {
			error: '모집인원 변경에 실패했습니다. 잠시 후 다시 시도해 주세요.',
			field: null,
			message: null,
			ok: false
		}
	}

	revalidateRecruitmentPaths()

	return {
		error: null,
		field: null,
		message: `모집인원이 ${capacity}명으로 변경되었습니다.`,
		ok: true
	}
}

/** 관리자 — 특정 인원 강제 취소 */
async function adminWithdrawRecruitmentAction(
	_prevState: AdminWithdrawState,
	formData: FormData
): Promise<AdminWithdrawState> {
	const authenticated = await isAdminAuthenticated()

	if (!authenticated) {
		return { error: '로그인이 필요합니다.', field: null, message: null, ok: false }
	}

	const recruitmentIdRaw = formData.get('recruitmentId')
	const employeeIdRaw = formData.get('employeeId')

	if (typeof recruitmentIdRaw !== 'string' || recruitmentIdRaw.length === 0) {
		return { error: '모집공고를 찾을 수 없습니다.', field: null, message: null, ok: false }
	}

	const recruitmentId = Number(recruitmentIdRaw)

	if (!Number.isInteger(recruitmentId) || recruitmentId <= 0) {
		return { error: '모집공고를 찾을 수 없습니다.', field: null, message: null, ok: false }
	}

	if (typeof employeeIdRaw !== 'string' || employeeIdRaw.length === 0) {
		return { error: '취소할 사원을 선택해 주세요.', field: 'employeeId', message: null, ok: false }
	}

	const employeeId = Number(employeeIdRaw)

	if (!Number.isInteger(employeeId) || employeeId <= 0) {
		return { error: '취소할 사원을 선택해 주세요.', field: 'employeeId', message: null, ok: false }
	}

	try {
		const result = await adminWithdrawFromRecruitment({ recruitmentId, employeeId })
		revalidateRecruitmentPaths()

		const cancelledMessage = `'${result.withdrawnEmployeeName}' 님을 취소했습니다.`

		if (result.promotedEmployeeName) {
			return {
				error: null,
				field: null,
				message: `${cancelledMessage} 예비 멤버 '${result.promotedEmployeeName}' 님이 본인원으로 승격되었습니다.`,
				ok: true
			}
		}

		return {
			error: null,
			field: null,
			message: cancelledMessage,
			ok: true
		}
	} catch (error) {
		if (isRecruitmentError(error)) {
			return { error: error.message, field: null, message: null, ok: false }
		}

		return {
			error: '취소 처리에 실패했습니다. 잠시 후 다시 시도해 주세요.',
			field: null,
			message: null,
			ok: false
		}
	}
}

export {
	adminWithdrawRecruitmentAction,
	createRecruitmentAction,
	deleteRecruitmentAction,
	updateRecruitmentAction,
	updateRecruitmentCapacityAction
}
export type {
	AdminWithdrawField,
	AdminWithdrawState,
	CreateRecruitmentField,
	CreateRecruitmentState,
	UpdateCapacityField,
	UpdateCapacityState
}
