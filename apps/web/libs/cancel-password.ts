const CANCEL_PASSWORD_MIN = 4
const CANCEL_PASSWORD_MAX = 20

/** 신청 취소 비밀번호 형식 검사. 실패 시 한글 사유 */
function getCancelPasswordError(password: string): string | null {
	if (password.length < CANCEL_PASSWORD_MIN) {
		return `취소 비밀번호는 ${CANCEL_PASSWORD_MIN}자 이상이어야 합니다.`
	}

	if (password.length > CANCEL_PASSWORD_MAX) {
		return `취소 비밀번호는 ${CANCEL_PASSWORD_MAX}자 이하여야 합니다.`
	}

	if (/\s/.test(password)) {
		return '취소 비밀번호에 공백을 넣을 수 없습니다.'
	}

	return null
}

export { CANCEL_PASSWORD_MAX, CANCEL_PASSWORD_MIN, getCancelPasswordError }
