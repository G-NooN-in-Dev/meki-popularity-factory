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
import { useState, useTransition } from 'react'

import { updateEmployeeAction, type UpdateEmployeeState } from '@/app/admin/employees/actions'
import {
	EMPLOYEE_STAR_MAX,
	EMPLOYEE_STAR_MIN,
	EMPLOYEE_STATUS_LABELS,
	EMPLOYEE_STATUSES,
	type EmployeeStatus,
	isEmployeeStatusWithReason
} from '@/libs/employee-constants'
import type { Employee } from '@/libs/employees.server'

const initialState = {
	error: null,
	field: null,
	message: null,
	ok: false
} satisfies UpdateEmployeeState

const starOptions = Array.from(
	{ length: EMPLOYEE_STAR_MAX - EMPLOYEE_STAR_MIN + 1 },
	(_, index) => EMPLOYEE_STAR_MIN + index
)

function formatStarLabel(star: number) {
	return star === 0 ? '없음' : '⭐'.repeat(star)
}

type EmployeeEditFormProps = {
	employee: Employee
	onSuccess: () => void
}

function EmployeeEditForm({ employee, onSuccess }: EmployeeEditFormProps) {
	const {
		id: employeeId,
		name: employeeName,
		note: employeeNote,
		star: employeeStar,
		status: employeeStatus,
		statusReason: employeeStatusReason
	} = employee
	const [state, setState] = useState<UpdateEmployeeState>(initialState)
	const [pending, startTransition] = useTransition()
	const [name, setName] = useState(employeeName)
	const [star, setStar] = useState(employeeStar)
	const [status, setStatus] = useState<EmployeeStatus>(employeeStatus)
	const [statusReason, setStatusReason] = useState(employeeStatusReason)
	const [note, setNote] = useState(employeeNote)

	const showStatusReason = isEmployeeStatusWithReason(status)

	const isDirty =
		name.trim() !== employeeName.trim() ||
		star !== employeeStar ||
		status !== employeeStatus ||
		statusReason.trim() !== employeeStatusReason.trim() ||
		note.trim() !== employeeNote.trim()

	/** 상태 변경 시 목록에서 행이 사라지며 언마운트되므로, useEffect 대신 await 직후 toast */
	function handleSubmit(formData: FormData) {
		startTransition(async () => {
			const result = await updateEmployeeAction(state, formData)

			if (result.ok && result.message) {
				toast.success(result.message)
				onSuccess()
				return
			}

			setState(result)

			if (result.error) {
				toast.error(result.error)
			}
		})
	}

	return (
		<form action={handleSubmit} className="flex flex-col gap-6">
			<input type="hidden" name="id" value={employeeId} />

			<div className="flex flex-col gap-4">
				<div className="flex flex-col gap-2">
					<Label htmlFor={`employee-edit-name-${employeeId}`}>이름</Label>
					<Input
						id={`employee-edit-name-${employeeId}`}
						name="name"
						required
						maxLength={255}
						autoComplete="off"
						value={name}
						onChange={(event) => setName(event.target.value)}
						aria-invalid={state.field === 'name' ? true : undefined}
					/>
				</div>

				<div className="flex flex-col gap-2">
					<p id={`employee-edit-star-label-${employeeId}`} className="text-sm leading-none font-medium">
						★ 티어
					</p>
					<input type="hidden" name="star" value={star} />
					<div
						role="group"
						aria-labelledby={`employee-edit-star-label-${employeeId}`}
						className="flex flex-wrap gap-1.5"
					>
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
					<p id={`employee-edit-status-label-${employeeId}`} className="text-sm leading-none font-medium">
						상태
					</p>
					<input type="hidden" name="status" value={status} />
					<div
						role="group"
						aria-labelledby={`employee-edit-status-label-${employeeId}`}
						className="flex flex-wrap gap-1.5"
					>
						{EMPLOYEE_STATUSES.map((option) => (
							<Button
								key={option}
								type="button"
								size="sm"
								variant={status === option ? 'default' : 'outline'}
								aria-pressed={status === option}
								onClick={() => setStatus(option)}
							>
								{EMPLOYEE_STATUS_LABELS[option]}
							</Button>
						))}
					</div>
				</div>

				{showStatusReason ? (
					<div className="flex flex-col gap-2">
						<Label htmlFor={`employee-edit-status-reason-${employeeId}`}>휴직/퇴직 사유</Label>
						<Input
							id={`employee-edit-status-reason-${employeeId}`}
							name="statusReason"
							required
							maxLength={500}
							autoComplete="off"
							placeholder="사유를 입력해 주세요"
							value={statusReason}
							onChange={(event) => setStatusReason(event.target.value)}
							aria-invalid={state.field === 'statusReason' ? true : undefined}
						/>
					</div>
				) : (
					// 재직이면 제출 시에만 사유를 ''. 전환 직후 state는 유지해 되돌리기 가능
					<input type="hidden" name="statusReason" value="" />
				)}

				<div className="flex flex-col gap-2">
					<Label htmlFor={`employee-edit-note-${employeeId}`}>비고</Label>
					<Textarea
						id={`employee-edit-note-${employeeId}`}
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
				<Button type="submit" disabled={pending || !isDirty}>
					{pending ? (
						<>
							수정 중
							<Spinner />
						</>
					) : (
						'수정'
					)}
				</Button>
			</DialogFooter>
		</form>
	)
}

type EmployeeEditDialogProps = {
	employee: Employee
}

/** 사원 편집 모달 (이름 / ★ 티어 / 상태 / 사유 / 비고) */
function EmployeeEditDialog({ employee }: EmployeeEditDialogProps) {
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
			<DialogTrigger
				render={
					<Button type="button" size="sm" variant="secondary" className="h-7 px-2.5 text-xs font-medium shadow-none" />
				}
			>
				편집
			</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>사원 편집</DialogTitle>
					<DialogDescription>사원 정보를 수정합니다.</DialogDescription>
				</DialogHeader>
				<EmployeeEditForm key={formKey} employee={employee} onSuccess={() => setOpen(false)} />
			</DialogContent>
		</Dialog>
	)
}

export default EmployeeEditDialog
export type { EmployeeEditDialogProps }
