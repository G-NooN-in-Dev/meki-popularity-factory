'use client'

import { Button } from '@shared/ui/button'
import { Input } from '@shared/ui/input'
import { Label } from '@shared/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@shared/ui/select'
import { Spinner } from '@shared/ui/spinner'
import { type FormEvent, type ReactNode } from 'react'

import type { ApplyRecruitmentState } from '@/app/employee/actions'
import { getApplyCtaLabel } from '@/features/employee/apply-status-message'
import { CANCEL_PASSWORD_MAX, CANCEL_PASSWORD_MIN } from '@/libs/cancel-password'
import type { Employee } from '@/libs/employees'

type ApplyFormFieldsProps = {
	/** 모바일/데스크탑 동시 마운트 시 라벨 id 충돌 방지 */
	idPrefix: string
	recruitmentId: number
	eligibleEmployees: Employee[]
	employeeId: string
	cancelPassword: string
	applyState: ApplyRecruitmentState
	isOpen: boolean
	isFull: boolean
	opensLabel: string
	canApply: boolean
	/** 신청·취소·검증 중이면 폼 비활성 */
	pending: boolean
	/** 신청 제출 중 (스피너) */
	applyPending: boolean
	onEmployeeIdChange: (value: string) => void
	onCancelPasswordChange: (value: string) => void
	onSubmit: (event: FormEvent<HTMLFormElement>) => void
	/** 사이드바용 안내. Drawer는 헤더 description을 쓰므로 생략 */
	statusHint?: ReactNode
	/** Drawer Content. 있으면 Select 옵션을 그 안으로 포털 (Drawer 스와이프·스크롤 충돌 방지). 없으면 생략 → body */
	selectPortalContainer?: HTMLElement | null
}

/** 신청 폼 (데스크탑 사이드 · 모바일 Drawer 공통) */
function ApplyFormFields({
	idPrefix,
	recruitmentId,
	eligibleEmployees,
	employeeId,
	cancelPassword,
	applyState,
	isOpen,
	isFull,
	opensLabel,
	canApply,
	pending,
	applyPending,
	onEmployeeIdChange,
	onCancelPasswordChange,
	onSubmit,
	statusHint,
	selectPortalContainer
}: ApplyFormFieldsProps) {
	const employeeFieldId = `${idPrefix}-apply-employee`
	const passwordFieldId = `${idPrefix}-apply-cancel-password`
	const inDrawer = Boolean(selectPortalContainer)
	const sortedEmployees = [...eligibleEmployees].sort((a, b) => a.name.localeCompare(b.name, 'ko'))
	const employeeItems = Object.fromEntries(sortedEmployees.map((employee) => [String(employee.id), employee.name]))
	const ctaLabel = getApplyCtaLabel({ isOpen, isFull, opensLabel })

	return (
		<div className="flex flex-col gap-4">
			{statusHint}

			<form onSubmit={onSubmit} className="flex flex-col gap-4">
				<input type="hidden" name="recruitmentId" value={recruitmentId} />

				<div className="flex flex-col gap-2">
					<Label htmlFor={employeeFieldId}>사원 선택</Label>
					<Select
						value={employeeId || null}
						onValueChange={(value) => onEmployeeIdChange(value ?? '')}
						disabled={pending || eligibleEmployees.length === 0}
						modal={!inDrawer}
						items={employeeItems}
					>
						<SelectTrigger
							id={employeeFieldId}
							className="w-full"
							aria-invalid={applyState.field === 'employeeId' ? true : undefined}
						>
							<SelectValue placeholder="사원을 선택해 주세요" />
						</SelectTrigger>
						{/* null이면 Base UI Portal이 body로 안 감 → Drawer일 때만 container 전달 */}
						<SelectContent
							alignItemWithTrigger={false}
							className="max-h-72"
							container={selectPortalContainer ?? undefined}
						>
							{sortedEmployees.map((employee) => (
								<SelectItem key={employee.id} value={String(employee.id)}>
									{employee.name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>

				<div className="flex flex-col gap-2">
					<Label htmlFor={passwordFieldId}>취소 비밀번호</Label>
					<Input
						id={passwordFieldId}
						name="cancelPassword"
						type="password"
						autoComplete="new-password"
						value={cancelPassword}
						maxLength={CANCEL_PASSWORD_MAX}
						disabled={pending}
						onChange={(event) => onCancelPasswordChange(event.target.value)}
						aria-invalid={applyState.field === 'cancelPassword' ? true : undefined}
						placeholder={`${CANCEL_PASSWORD_MIN}~${CANCEL_PASSWORD_MAX}자`}
					/>
					<p className="text-muted-foreground text-xs">신청 후 취소할 때 사용합니다. 다른 사람에게 알려주지 마세요.</p>
				</div>

				<Button type="submit" disabled={!canApply || pending}>
					{applyPending ? (
						<>
							신청 중
							<Spinner />
						</>
					) : (
						ctaLabel
					)}
				</Button>
			</form>
		</div>
	)
}

export { ApplyFormFields }
export type { ApplyFormFieldsProps }
