'use client'

import { Button } from '@shared/ui/button'
import { toast } from '@shared/ui/sonner'
import { Spinner } from '@shared/ui/spinner'
import { Textarea } from '@shared/ui/textarea'
import { useState, useTransition } from 'react'

import { saveNoticeAction, type SaveNoticeState } from '@/app/admin/notice/actions'
import { normalizeNoticeBody } from '@/libs/notice-body'
import { NOTICE_BODY_MAX } from '@/libs/notice-constants'

const initialState = {
	error: null,
	field: null,
	message: null,
	ok: false
} satisfies SaveNoticeState

type NoticeEditFormProps = {
	initialBody: string
}

function NoticeEditForm({ initialBody }: NoticeEditFormProps) {
	const [state, setState] = useState<SaveNoticeState>(initialState)
	const [pending, startTransition] = useTransition()
	const [body, setBody] = useState(() => normalizeNoticeBody(initialBody))
	const [savedBody, setSavedBody] = useState(() => normalizeNoticeBody(initialBody))
	const isDirty = normalizeNoticeBody(body) !== savedBody

	/** 저장 직후 dirty를 끄기 위해 await 결과에서 기준값을 갱신 */
	function handleSubmit(formData: FormData) {
		startTransition(async () => {
			const result = await saveNoticeAction(state, formData)

			if (result.ok && result.message) {
				toast.success(result.message)
				const normalized = normalizeNoticeBody(String(formData.get('body') ?? ''))
				setBody(normalized)
				setSavedBody(normalized)
				setState(result)
				return
			}

			setState(result)

			if (result.error) {
				toast.error(result.error)
			}
		})
	}

	return (
		<form action={handleSubmit} className="flex max-w-2xl flex-col gap-6">
			<div className="flex flex-col gap-2">
				<Textarea
					id="notice-body"
					name="body"
					rows={16}
					maxLength={NOTICE_BODY_MAX}
					placeholder={'첫 번째 문단을 작성하세요.\n\n두 번째 문단을 작성하세요.'}
					value={body}
					onChange={(event) => setBody(event.target.value)}
					aria-invalid={state.field === 'body' ? true : undefined}
					className="min-h-64 font-sans"
				/>
				<p className="text-muted-foreground text-right text-xs">
					{body.length.toLocaleString('ko-KR')} / {NOTICE_BODY_MAX.toLocaleString('ko-KR')}
				</p>
			</div>

			<div className="flex items-center gap-3">
				<Button type="submit" disabled={pending || !isDirty}>
					{pending ? <Spinner /> : '저장'}
				</Button>
			</div>
		</form>
	)
}

export default NoticeEditForm
