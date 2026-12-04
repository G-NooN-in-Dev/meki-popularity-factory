'use client'

import { Button } from '@shared/ui/button'
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger
} from '@shared/ui/dialog'
import { Input } from '@shared/ui/input'
import { Label } from '@shared/ui/label'
import { toast } from '@shared/ui/sonner'
import { Spinner } from '@shared/ui/spinner'
import { Textarea } from '@shared/ui/textarea'
import { useActionState, useEffect, useState } from 'react'

import { createEmployeeAction, type CreateEmployeeState } from '@/app/admin/employees/actions'
import { EMPLOYEE_STAR_MAX, EMPLOYEE_STAR_MIN } from '@/libs/employee-constants'

const initialState = {
	error: null,
	field: null,
	ok: false
} satisfies CreateEmployeeState

const starOptions = Array.from(
	{ length: EMPLOYEE_STAR_MAX - EMPLOYEE_STAR_MIN + 1 },
	(_, index) => EMPLOYEE_STAR_MIN + index
)

function formatStarLabel(star: number) {
	return star === 0 ? '없음' : '⭐'.repeat(star)
}

type EmployeeCreateFormProps = {
	onSuccess: () => void
}

function EmployeeCreateForm({ onSuccess }: EmployeeCreateFormProps) {
	const [state, formAction, pending] = useActionState(createEmployeeAction, initialState)
	const [name, setName] = useState('')
	const [star, setStar] = useState(0)
	const [note, setNote] = useState('')
	const canSubmit = name.trim() !== ''

	useEffect(() => {
		if (state.ok) {
			toast.success('사원이 등록되었습니다.')
			onSuccess()
			return
		}

		if (state.error) {
			toast.error(state.error)
		}
	}, [state.ok, state.error, onSuccess])

	return (
		<form action={formAction} className="flex flex-col gap-6">
			<div className="flex flex-col gap-4">
				<div className="flex flex-col gap-2">
					<Label htmlFor="employee-name">이름</Label>
					<Input
						id="employee-name"
						name="name"
						required
						maxLength={255}
						autoComplete="off"
						placeholder="사원 이름"
						value={name}
						onChange={(event) => setName(event.target.value)}
						aria-invalid={state.field === 'name' ? true : undefined}
					/>
				</div>

				<div className="flex flex-col gap-2">
					<p id="employee-star-label" className="text-sm leading-none font-medium">
						★ 티어
					</p>
					<input type="hidden" name="star" value={star} />
					<div role="group" aria-labelledby="employee-star-label" className="flex flex-wrap gap-1.5">
						{starOptions.map((option) => (
							<Button
								key={option}
								type="button"
								size="sm"
								variant={star === option ? 'default' : 'outline'}
								aria-pressed={star === option}
								onClick={() => setStar(option)}
							>
								{formatStarLabel(option)}
							</Button>
						))}
					</div>
				</div>

				<div className="flex flex-col gap-2">
					<Label htmlFor="employee-note">비고</Label>
					<Textarea
						id="employee-note"
						name="note"
						maxLength={500}
						placeholder="필요하면 메모를 남겨 주세요"
						value={note}
						onChange={(event) => setNote(event.target.value)}
						aria-invalid={state.field === 'note' ? true : undefined}
						className="resize-none"
					/>
				</div>
			</div>

			<DialogFooter>
				<DialogClose render={<Button type="button" variant="outline" />}>취소</DialogClose>
				<Button type="submit" disabled={pending || !canSubmit}>
					{pending ? (
						<>
							등록 중
							<Spinner />
						</>
					) : (
						'등록'
					)}
				</Button>
			</DialogFooter>
		</form>
	)
}

/** 사원 등록 모달 (이름 / ★ 티어 / 비고) */
function EmployeeCreateDialog() {
	const [open, setOpen] = useState(false)
	const [formKey, setFormKey] = useState(0)

	function handleOpenChange(nextOpen: boolean) {
		setOpen(nextOpen)

		// 닫을 때 폼·액션 상태를 초기화
		if (!nextOpen) {
			setFormKey((key) => key + 1)
		}
	}

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogTrigger render={<Button />}>사원 등록</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>사원 등록</DialogTitle>
					<DialogDescription>사원 정보를 입력하세요.</DialogDescription>
				</DialogHeader>
				<EmployeeCreateForm key={formKey} onSuccess={() => setOpen(false)} />
			</DialogContent>
		</Dialog>
	)
}

export default EmployeeCreateDialog
