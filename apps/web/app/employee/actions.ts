'use server'

import { revalidatePath } from 'next/cache'

import { getCancelPasswordError } from '@/libs/cancel-password'
import {
	applyToRecruitment,
	isRecruitmentError,
	verifyRecruitmentCancelPassword,
	withdrawFromRecruitment
} from '@/libs/recruitment.server'

type ApplyRecruitmentField = 'employeeId' | 'cancelPassword'

type ApplyRecruitmentState = {
	error: string | null
	field: ApplyRecruitmentField | null
	ok: boolean
	message: string | null
}

type WithdrawRecruitmentField = 'employeeId' | 'cancelPassword'

type WithdrawRecruitmentState = {
	error: string | null
	field: WithdrawRecruitmentField | null
	ok: boolean
	message: string | null
}

type VerifyWithdrawPasswordField = 'employeeId' | 'cancelPassword'

type VerifyWithdrawPasswordState = {
	error: string | null
	field: VerifyWithdrawPasswordField | null
	ok: boolean
	message: string | null
}

function revalidateRecruitmentPaths() {
	revalidatePath('/employee')
	revalidatePath('/admin')
	revalidatePath('/admin/recruitment')
}

/** 금일 모집공고 신청 (자리 있으면 본인원, 없으면 예비) */
async function applyRecruitmentAction(
	_prevState: ApplyRecruitmentState,
	formData: FormData
): Promise<ApplyRecruitmentState> {
	const recruitmentIdRaw = formData.get('recruitmentId')
	const employeeIdRaw = formData.get('employeeId')
	const cancelPasswordRaw = formData.get('cancelPassword')

	if (typeof recruitmentIdRaw !== 'string' || recruitmentIdRaw.length === 0) {
		return { error: '모집공고를 찾을 수 없습니다.', field: null, message: null, ok: false }
	}

	const recruitmentId = Number(recruitmentIdRaw)

	if (!Number.isInteger(recruitmentId) || recruitmentId <= 0) {
		return { error: '모집공고를 찾을 수 없습니다.', field: null, message: null, ok: false }
	}

	if (typeof employeeIdRaw !== 'string' || employeeIdRaw.length === 0) {
		return { error: '신청할 사원을 선택해 주세요.', field: 'employeeId', message: null, ok: false }
	}

	const employeeId = Number(employeeIdRaw)

	if (!Number.isInteger(employeeId) || employeeId <= 0) {
		return { error: '신청할 사원을 선택해 주세요.', field: 'employeeId', message: null, ok: false }
	}

	if (typeof cancelPasswordRaw !== 'string') {
		return {
			error: '취소 비밀번호를 입력해 주세요.',
			field: 'cancelPassword',
			message: null,
			ok: false
		}
	}

	const cancelPassword = cancelPasswordRaw
	const passwordError = getCancelPasswordError(cancelPassword)

	if (passwordError) {
		return { error: passwordError, field: 'cancelPassword', message: null, ok: false }
	}

	try {
		const result = await applyToRecruitment({ recruitmentId, employeeId, cancelPassword })
		revalidateRecruitmentPaths()

		if (result.kind === 'waitlisted') {
			return {
				error: null,
				field: null,
				message: `정원이 마감되어 예비 ${result.waitlistNumber}번으로 등록되었습니다.`,
				ok: true
			}
		}

		return {
			error: null,
			field: null,
			message: '신청이 완료되어 자리에 배치되었습니다.',
			ok: true
		}
	} catch (error) {
		if (isRecruitmentError(error)) {
			return { error: error.message, field: null, message: null, ok: false }
		}

		return {
			error: '신청에 실패했습니다. 잠시 후 다시 시도해 주세요.',
			field: null,
			message: null,
			ok: false
		}
	}
}

/** 취소 전 비밀번호만 검증. 성공 후 확인 AlertDialog로 이어간다 */
async function verifyWithdrawPasswordAction(
	_prevState: VerifyWithdrawPasswordState,
	formData: FormData
): Promise<VerifyWithdrawPasswordState> {
	const recruitmentIdRaw = formData.get('recruitmentId')
	const employeeIdRaw = formData.get('employeeId')
	const cancelPasswordRaw = formData.get('cancelPassword')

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

	if (typeof cancelPasswordRaw !== 'string' || cancelPasswordRaw.length === 0) {
		return {
			error: '취소 비밀번호를 입력해 주세요.',
			field: 'cancelPassword',
			message: null,
			ok: false
		}
	}

	const cancelPassword = cancelPasswordRaw
	const passwordError = getCancelPasswordError(cancelPassword)

	if (passwordError) {
		return { error: passwordError, field: 'cancelPassword', message: null, ok: false }
	}

	try {
		await verifyRecruitmentCancelPassword({ recruitmentId, employeeId, cancelPassword })

		return {
			error: null,
			field: null,
			message: null,
			ok: true
		}
	} catch (error) {
		if (isRecruitmentError(error)) {
			const field = error.message.includes('비밀번호') ? 'cancelPassword' : null
			return { error: error.message, field, message: null, ok: false }
		}

		return {
			error: '비밀번호 확인에 실패했습니다. 잠시 후 다시 시도해 주세요.',
			field: null,
			message: null,
			ok: false
		}
	}
}

/** 본인원·예비 취소 (본인원 이탈 시 예비 승격). 신청 시 만든 비밀번호 필요 */
async function withdrawRecruitmentAction(
	_prevState: WithdrawRecruitmentState,
	formData: FormData
): Promise<WithdrawRecruitmentState> {
	const recruitmentIdRaw = formData.get('recruitmentId')
	const employeeIdRaw = formData.get('employeeId')
	const cancelPasswordRaw = formData.get('cancelPassword')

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

	if (typeof cancelPasswordRaw !== 'string' || cancelPasswordRaw.length === 0) {
		return {
			error: '취소 비밀번호를 입력해 주세요.',
			field: 'cancelPassword',
			message: null,
			ok: false
		}
	}

	const cancelPassword = cancelPasswordRaw
	const passwordError = getCancelPasswordError(cancelPassword)

	if (passwordError) {
		return { error: passwordError, field: 'cancelPassword', message: null, ok: false }
	}

	try {
		const result = await withdrawFromRecruitment({ recruitmentId, employeeId, cancelPassword })
		revalidateRecruitmentPaths()

		if (result.promotedEmployeeName) {
			return {
				error: null,
				field: null,
				message: `취소되었습니다. 예비 멤버 '${result.promotedEmployeeName}' 님이 본인원으로 승격되었습니다.`,
				ok: true
			}
		}

		return {
			error: null,
			field: null,
			message: '신청·배치가 취소되었습니다.',
			ok: true
		}
	} catch (error) {
		if (isRecruitmentError(error)) {
			const field = error.message.includes('비밀번호') ? 'cancelPassword' : null
			return { error: error.message, field, message: null, ok: false }
		}

		return {
			error: '취소에 실패했습니다. 잠시 후 다시 시도해 주세요.',
			field: null,
			message: null,
			ok: false
		}
	}
}

export { applyRecruitmentAction, verifyWithdrawPasswordAction, withdrawRecruitmentAction }
export type {
	ApplyRecruitmentField,
	ApplyRecruitmentState,
	VerifyWithdrawPasswordField,
	VerifyWithdrawPasswordState,
	WithdrawRecruitmentField,
	WithdrawRecruitmentState
}
