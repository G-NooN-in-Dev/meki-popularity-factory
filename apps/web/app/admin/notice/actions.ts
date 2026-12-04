'use server'

import { revalidatePath } from 'next/cache'

import { isAdminAuthenticated } from '@/libs/admin-auth.server'
import { saveNotice } from '@/libs/notice.server'
import { normalizeNoticeBody } from '@/libs/notice-body'
import { NOTICE_BODY_MAX } from '@/libs/notice-constants'

type SaveNoticeField = 'body'

type SaveNoticeState = {
	error: string | null
	field: SaveNoticeField | null
	ok: boolean
	message: string | null
}

/** 공지 저장 */
async function saveNoticeAction(_prevState: SaveNoticeState, formData: FormData): Promise<SaveNoticeState> {
	const authenticated = await isAdminAuthenticated()

	if (!authenticated) {
		return { error: '로그인이 필요합니다.', field: null, message: null, ok: false }
	}

	const bodyRaw = formData.get('body')

	if (typeof bodyRaw !== 'string') {
		return { error: '공지 본문 형식이 올바르지 않습니다.', field: 'body', message: null, ok: false }
	}

	// 개행 통일 + 앞뒤 개행 제거, 문단 사이 개행은 유지
	const body = normalizeNoticeBody(bodyRaw)

	if (body.length > NOTICE_BODY_MAX) {
		return {
			error: `공지 본문은 ${NOTICE_BODY_MAX.toLocaleString('ko-KR')}자 이하여야 합니다.`,
			field: 'body',
			message: null,
			ok: false
		}
	}

	try {
		await saveNotice({ body })
	} catch {
		return {
			error: '공지 저장에 실패했습니다. 잠시 후 다시 시도해 주세요.',
			field: null,
			message: null,
			ok: false
		}
	}

	revalidatePath('/admin/notice')
	revalidatePath('/')
	return {
		error: null,
		field: null,
		message: '공지가 저장되었습니다.',
		ok: true
	}
}

export { saveNoticeAction }
export type { SaveNoticeField, SaveNoticeState }
