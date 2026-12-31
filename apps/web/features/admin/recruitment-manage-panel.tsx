'use client'

import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle
} from '@shared/ui/alert-dialog'
import { Button } from '@shared/ui/button'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@shared/ui/drawer'
import { Separator } from '@shared/ui/separator'
import { toast } from '@shared/ui/sonner'
import { Spinner } from '@shared/ui/spinner'
import { useState, useTransition } from 'react'

import {
	createRecruitmentAction,
	type CreateRecruitmentState,
	deleteRecruitmentAction,
	updateRecruitmentAction
} from '@/app/admin/recruitment/actions'
import RecruitmentCreateForm, { type RecruitmentCreateFormProps } from '@/features/admin/recruitment-create-form'
import RecruitmentTodayAdminPanel from '@/features/admin/recruitment-today-admin-panel'
import type { Employee } from '@/libs/employees'
import { buildKstDateTimeLocalFromTime, toKstDateTimeLocalValue } from '@/libs/kst-date'
import { RECRUITMENT_CAPACITY } from '@/libs/recruitment-constants'
import type { TodayRecruitmentDetail } from '@/libs/recruitment-types'

const initialState = {
	error: null,
	field: null,
	message: null,
	ok: false
} satisfies CreateRecruitmentState

type RecruitmentManagePanelProps = {
	activeEmployees: Employee[]
	today: TodayRecruitmentDetail | null
}

/** DB 시각 → 폼의 `HH:mm` 값 (KST) */
function toHmValue(date: Date | string): string {
	return toKstDateTimeLocalValue(new Date(date)).slice(11, 16)
}

/** 관리자 — 모집공고 생성/수정. md+: 현황 | 폼, 모바일: 현황 + Drawer 폼 */
function RecruitmentManagePanel({ activeEmployees, today }: RecruitmentManagePanelProps) {
	const isEdit = today !== null
	const recruitmentId = today?.recruitment.id ?? null
	const [state, setState] = useState<CreateRecruitmentState>(initialState)
	const [pending, startTransition] = useTransition()
	const [deleteOpen, setDeleteOpen] = useState(false)
	const [formDrawerOpen, setFormDrawerOpen] = useState(false)
	const [formDrawerContainer, setFormDrawerContainer] = useState<HTMLDivElement | null>(null)
	const [startsAt, setStartsAt] = useState(() => (today ? toHmValue(today.recruitment.startsAt) : ''))
	const [opensAt, setOpensAt] = useState(() => (today ? toHmValue(today.recruitment.opensAt) : ''))
	const [capacity, setCapacity] = useState(() => String(today?.recruitment.capacity ?? RECRUITMENT_CAPACITY))
	const [description, setDescription] = useState(() => today?.recruitment.description ?? '')
	const [preferredMembers, setPreferredMembers] = useState<Employee[]>(() => {
		if (!today) {
			return []
		}

		// 좌석 순서대로 우대 멤버를 복원
		return today.members
			.filter((member) => member.role === 'fixed')
			.sort((a, b) => a.seatOrder - b.seatOrder)
			.flatMap((member) => activeEmployees.find((employee) => employee.id === member.employeeId) ?? [])
	})

	const capacityValue = Number(capacity)
	const canSubmit = startsAt.length > 0 && opensAt.length > 0 && preferredMembers.length <= capacityValue
	const formTitle = isEdit ? '공고 수정' : '공고 생성'

	function handleSubmit(formData: FormData) {
		const startsAtValue = buildKstDateTimeLocalFromTime(startsAt)
		const opensAtValue = buildKstDateTimeLocalFromTime(opensAt)

		if (startsAtValue) {
			formData.set('startsAt', startsAtValue)
		}

		if (opensAtValue) {
			formData.set('opensAt', opensAtValue)
		}

		startTransition(async () => {
			const result = isEdit
				? await updateRecruitmentAction(state, formData)
				: await createRecruitmentAction(state, formData)

			if (result.ok && result.message) {
				toast.success(result.message)
				setFormDrawerOpen(false)
				setState(result)
				return
			}

			setState(result)

			if (result.error) {
				toast.error(result.error)
			}
		})
	}

	function handleDelete() {
		if (recruitmentId === null) {
			return
		}

		const formData = new FormData()
		formData.set('recruitmentId', String(recruitmentId))

		startTransition(async () => {
			const result = await deleteRecruitmentAction(state, formData)

			setDeleteOpen(false)

			if (result.ok && result.message) {
				toast.success(result.message)
				setFormDrawerOpen(false)
				// 공고가 사라지면 page에서 key가 바뀌어 패널이 생성 모드로 다시 마운트된다.
				return
			}

			setState(result)

			if (result.error) {
				toast.error(result.error)
			}
		})
	}

	function handlePreferredMembersChange(next: Employee[] | null | undefined) {
		const selected = next ?? []

		if (selected.length > capacityValue) {
			return
		}

		setPreferredMembers(selected)
	}

	function handleCapacityChange(next: string | null) {
		if (!next) {
			return
		}

		const nextCapacity = Number(next)
		setCapacity(next)

		if (preferredMembers.length > nextCapacity) {
			setPreferredMembers(preferredMembers.slice(0, nextCapacity))
		}
	}

	const formProps = {
		activeEmployees,
		recruitmentId,
		startsAt,
		opensAt,
		capacity,
		description,
		preferredMembers,
		state,
		pending,
		canSubmit,
		onStartsAtChange: setStartsAt,
		onOpensAtChange: setOpensAt,
		onCapacityChange: handleCapacityChange,
		onDescriptionChange: setDescription,
		onPreferredMembersChange: handlePreferredMembersChange,
		onSubmit: handleSubmit,
		onDeleteClick: isEdit ? () => setDeleteOpen(true) : undefined
	} satisfies Omit<RecruitmentCreateFormProps, 'idPrefix' | 'selectPortalContainer' | 'className'>

	const deleteDialog = (
		<AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>오늘의 모집공고를 삭제할까요?</AlertDialogTitle>
					<AlertDialogDescription>
						신청·예비·우대 멤버 배치가 모두 함께 삭제되며 되돌릴 수 없습니다.
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel disabled={pending}>닫기</AlertDialogCancel>
					<AlertDialogAction type="button" variant="destructive" disabled={pending} onClick={handleDelete}>
						{pending ? <Spinner /> : '삭제하기'}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	)

	// 공고 없음: 생성 폼만 (반응형 2열 불필요)
	if (!today) {
		return (
			<>
				<section className="flex flex-col gap-4">
					<h2 className="text-lg font-semibold tracking-tight">{formTitle}</h2>
					<RecruitmentCreateForm idPrefix="create" className="flex max-w-2xl flex-col gap-6" {...formProps} />
				</section>
				{deleteDialog}
			</>
		)
	}

	return (
		<>
			{/* tab 미만: 상단 CTA → Drawer. */}
			<div className="tab:hidden mb-6 flex flex-col gap-3">
				<Button type="button" disabled={pending} onClick={() => setFormDrawerOpen(true)}>
					{formTitle}
				</Button>
			</div>

			{/* tab+: 현황 | 수정 폼. 그보다 좁으면 현황만 */}
			<div className="tab:grid tab:grid-cols-[minmax(0,1fr)_auto_28rem] tab:gap-6 flex flex-col gap-10">
				<section className="tab:bg-muted/40 tab:rounded-xl tab:p-6 flex flex-col gap-4">
					<h2 className="text-lg font-semibold tracking-tight">오늘의 공고</h2>
					<RecruitmentTodayAdminPanel detail={today} />
				</section>

				<Separator orientation="vertical" className="tab:block hidden" />

				<section className="tab:bg-muted/40 tab:sticky tab:top-4 tab:flex tab:self-start tab:rounded-xl tab:p-6 hidden w-full flex-col gap-4">
					<h2 className="text-lg font-semibold tracking-tight">{formTitle}</h2>
					<RecruitmentCreateForm idPrefix="desktop" className="flex flex-col gap-6" {...formProps} />
				</section>
			</div>

			<Drawer
				open={formDrawerOpen}
				onOpenChange={(open) => {
					if (!open && pending) {
						return
					}

					setFormDrawerOpen(open)
				}}
			>
				<DrawerContent ref={setFormDrawerContainer}>
					<DrawerHeader className="text-left">
						<DrawerTitle>{formTitle}</DrawerTitle>
						<DrawerDescription>시작·모집시간, 우대 멤버, 설명을 수정할 수 있습니다.</DrawerDescription>
					</DrawerHeader>
					<div className="overflow-y-auto overscroll-contain px-4 pb-6" data-base-ui-swipe-ignore="">
						<RecruitmentCreateForm
							idPrefix="mobile"
							className="flex flex-col gap-6"
							selectPortalContainer={formDrawerContainer}
							{...formProps}
						/>
					</div>
				</DrawerContent>
			</Drawer>

			{deleteDialog}
		</>
	)
}

export default RecruitmentManagePanel
