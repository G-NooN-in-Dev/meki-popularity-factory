'use server'

import { revalidatePath } from 'next/cache'

import { isAdminAuthenticated } from '@/libs/admin-auth.server'
import {
	EMPLOYEE_NAME_MAX,
	EMPLOYEE_NOTE_MAX,
	EMPLOYEE_STAR_MAX,
	EMPLOYEE_STAR_MIN,
	EMPLOYEE_STATUS_REASON_MAX,
	EMPLOYEE_STATUSES,
	type EmployeeStatus,
	isEmployeeStatusWithReason
} from '@/libs/employee-constants'
import { createEmployee, updateEmployee } from '@/libs/employees.server'

type CreateEmployeeField = 'name' | 'star' | 'note'

type CreateEmployeeState = {
	error: string | null
	/** 에러가 난 입력 필드. 없으면 null */
	field: CreateEmployeeField | null
	ok: boolean
}

type UpdateEmployeeField = 'name' | 'star' | 'status' | 'statusReason' | 'note'

type UpdateEmployeeState = {
	error: string | null
	field: UpdateEmployeeField | null
	ok: boolean
	/** 성공 시 toast에 보여줄 메시지 */
	message: string | null
}

function isEmployeeStatus(value: string): value is EmployeeStatus {
	return (EMPLOYEE_STATUSES as readonly string[]).includes(value)
}

/** 사원 변경이 반영되는 관리자·사원 화면 */
function revalidateEmployeePaths() {
	revalidatePath('/admin/employees')
	revalidatePath('/admin/recruitment')
	revalidatePath('/employee')
	revalidatePath('/employee/list')
}

/** 상태 변경 우선, 그 외는 일반 수정 메시지 */
function buildUpdateSuccessMessage(name: string, previousStatus: EmployeeStatus, nextStatus: EmployeeStatus) {
	if (previousStatus === nextStatus) {
		return `'${name}' 님의 정보가 수정되었습니다.`
	}

	if (nextStatus === 'absent') {
		return `'${name}' 님의 상태가 휴직으로 변경되었습니다.`
	}

	if (nextStatus === 'retired') {
		return `'${name}' 님의 상태가 퇴직으로 변경되었습니다.`
	}

	return `'${name}' 님의 상태가 복직으로 변경되었습니다.`
}

/** 사원 등록 */
async function createEmployeeAction(_prevState: CreateEmployeeState, formData: FormData): Promise<CreateEmployeeState> {
	const authenticated = await isAdminAuthenticated()

	if (!authenticated) {
		return { error: '로그인이 필요합니다.', field: null, ok: false }
	}

	const nameRaw = formData.get('name')
	const starRaw = formData.get('star')
	const noteRaw = formData.get('note')

	if (typeof nameRaw !== 'string' || nameRaw.trim().length === 0) {
		return { error: '이름을 입력해 주세요.', field: 'name', ok: false }
	}

	const name = nameRaw.trim()

	if (name.length > EMPLOYEE_NAME_MAX) {
		return {
			error: `이름은 ${EMPLOYEE_NAME_MAX}자 이하여야 합니다.`,
			field: 'name',
			ok: false
		}
	}

	if (typeof starRaw !== 'string' || starRaw.length === 0) {
		return { error: '★ 티어를 선택해 주세요.', field: 'star', ok: false }
	}

	const star = Number(starRaw)

	if (!Number.isInteger(star) || star < EMPLOYEE_STAR_MIN || star > EMPLOYEE_STAR_MAX) {
		return {
			error: `★ 티어는 ${EMPLOYEE_STAR_MIN}~${EMPLOYEE_STAR_MAX}만 가능합니다.`,
			field: 'star',
			ok: false
		}
	}

	if (typeof noteRaw !== 'string') {
		return { error: '비고 형식이 올바르지 않습니다.', field: 'note', ok: false }
	}

	const note = noteRaw.trim()

	if (note.length > EMPLOYEE_NOTE_MAX) {
		return {
			error: `비고는 ${EMPLOYEE_NOTE_MAX}자 이하여야 합니다.`,
			field: 'note',
			ok: false
		}
	}

	try {
		await createEmployee({ name, star, note })
	} catch {
		return {
			error: '사원 등록에 실패했습니다. 잠시 후 다시 시도해 주세요.',
			field: null,
			ok: false
		}
	}

	revalidateEmployeePaths()
	return { error: null, field: null, ok: true }
}

/** 사원 수정 */
async function updateEmployeeAction(_prevState: UpdateEmployeeState, formData: FormData): Promise<UpdateEmployeeState> {
	const authenticated = await isAdminAuthenticated()

	if (!authenticated) {
		return { error: '로그인이 필요합니다.', field: null, message: null, ok: false }
	}

	const idRaw = formData.get('id')
	const nameRaw = formData.get('name')
	const starRaw = formData.get('star')
	const statusRaw = formData.get('status')
	const statusReasonRaw = formData.get('statusReason')
	const noteRaw = formData.get('note')

	if (typeof idRaw !== 'string' || idRaw.length === 0) {
		return { error: '사원을 찾을 수 없습니다.', field: null, message: null, ok: false }
	}

	const id = Number(idRaw)

	if (!Number.isInteger(id) || id <= 0) {
		return { error: '사원을 찾을 수 없습니다.', field: null, message: null, ok: false }
	}

	if (typeof nameRaw !== 'string' || nameRaw.trim().length === 0) {
		return { error: '이름을 입력해 주세요.', field: 'name', message: null, ok: false }
	}

	const name = nameRaw.trim()

	if (name.length > EMPLOYEE_NAME_MAX) {
		return {
			error: `이름은 ${EMPLOYEE_NAME_MAX}자 이하여야 합니다.`,
			field: 'name',
			message: null,
			ok: false
		}
	}

	if (typeof starRaw !== 'string' || starRaw.length === 0) {
		return { error: '★ 티어를 선택해 주세요.', field: 'star', message: null, ok: false }
	}

	const star = Number(starRaw)

	if (!Number.isInteger(star) || star < EMPLOYEE_STAR_MIN || star > EMPLOYEE_STAR_MAX) {
		return {
			error: `★ 티어는 ${EMPLOYEE_STAR_MIN}~${EMPLOYEE_STAR_MAX}만 가능합니다.`,
			field: 'star',
			message: null,
			ok: false
		}
	}

	if (typeof statusRaw !== 'string' || !isEmployeeStatus(statusRaw)) {
		return { error: '상태를 선택해 주세요.', field: 'status', message: null, ok: false }
	}

	const status = statusRaw

	// 복직 시 사유 제거, 휴직/퇴직 시 사유 필수
	let statusReason = ''

	if (isEmployeeStatusWithReason(status)) {
		if (typeof statusReasonRaw !== 'string') {
			return {
				error: '휴직/퇴직 사유 형식이 올바르지 않습니다.',
				field: 'statusReason',
				message: null,
				ok: false
			}
		}

		statusReason = statusReasonRaw.trim()

		if (statusReason.length === 0) {
			return {
				error: '휴직/퇴직 사유를 입력해 주세요.',
				field: 'statusReason',
				message: null,
				ok: false
			}
		}

		if (statusReason.length > EMPLOYEE_STATUS_REASON_MAX) {
			return {
				error: `휴직/퇴직 사유는 ${EMPLOYEE_STATUS_REASON_MAX}자 이하여야 합니다.`,
				field: 'statusReason',
				message: null,
				ok: false
			}
		}
	}

	if (typeof noteRaw !== 'string') {
		return { error: '비고 형식이 올바르지 않습니다.', field: 'note', message: null, ok: false }
	}

	const note = noteRaw.trim()

	if (note.length > EMPLOYEE_NOTE_MAX) {
		return {
			error: `비고는 ${EMPLOYEE_NOTE_MAX}자 이하여야 합니다.`,
			field: 'note',
			message: null,
			ok: false
		}
	}

	try {
		const { previousStatus } = await updateEmployee({
			id,
			name,
			star,
			status,
			statusReason,
			note
		})

		revalidateEmployeePaths()
		return {
			error: null,
			field: null,
			message: buildUpdateSuccessMessage(name, previousStatus, status),
			ok: true
		}
	} catch {
		return {
			error: '사원 수정에 실패했습니다. 잠시 후 다시 시도해 주세요.',
			field: null,
			message: null,
			ok: false
		}
	}
}

export { createEmployeeAction, updateEmployeeAction }
export type { CreateEmployeeField, CreateEmployeeState, UpdateEmployeeField, UpdateEmployeeState }
