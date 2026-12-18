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
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@shared/ui/dialog'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@shared/ui/drawer'
import { Input } from '@shared/ui/input'
import { Label } from '@shared/ui/label'
import { Separator } from '@shared/ui/separator'
import { toast } from '@shared/ui/sonner'
import { Spinner } from '@shared/ui/spinner'
import { type FormEvent, useEffect, useMemo, useState, useTransition } from 'react'

import {
	applyRecruitmentAction,
	type ApplyRecruitmentState,
	verifyWithdrawPasswordAction,
	type VerifyWithdrawPasswordState,
	withdrawRecruitmentAction,
	type WithdrawRecruitmentState
} from '@/app/employee/actions'
import { ApplyFormFields, type ApplyFormFieldsProps } from '@/features/employee/apply-form-fields'
import {
	getApplyEntryCtaLabel,
	getApplyStatusClassName,
	getApplyStatusMessage
} from '@/features/employee/apply-status-message'
import RecruitmentStatusPanel from '@/features/recruitment/recruitment-status-panel'
import { CANCEL_PASSWORD_MAX, getCancelPasswordError } from '@/libs/cancel-password'
import type { Employee } from '@/libs/employees'
import { formatKstDateTime, toDate } from '@/libs/kst-date'
import { RECRUITMENT_MEMBER_ROLE_LABELS } from '@/libs/recruitment-constants'
import type { TodayRecruitmentDetail } from '@/libs/recruitment-types'

const applyInitialState = {
	error: null,
	field: null,
	message: null,
	ok: false
} satisfies ApplyRecruitmentState

const withdrawInitialState = {
	error: null,
	field: null,
	message: null,
	ok: false
} satisfies WithdrawRecruitmentState

const verifyPasswordInitialState = {
	error: null,
	field: null,
	message: null,
	ok: false
} satisfies VerifyWithdrawPasswordState

type TodayRecruitmentPanelProps = {
	activeEmployees: Employee[]
	today: TodayRecruitmentDetail | null
	nowIso: string
}

type DialogPosition = {
	top: string
	left: string
}

const CENTER_DIALOG_POSITION = { top: '50%', left: '50%' } satisfies DialogPosition

/**
 * 다이얼로그 top만 뷰포트 안 안전한 범위에서 랜덤. left는 가로 중앙 고정.
 * -translate-1/2 기준이라 halfH + padding 안쪽으로만 뽑고, 공간이 없으면 중앙.
 */
function pickRandomDialogPosition(): DialogPosition {
	const pad = 16
	const estimatedHeight = 240

	const viewport = window.visualViewport
	const vh = viewport?.height ?? window.innerHeight
	const offsetTop = viewport?.offsetTop ?? 0

	const dialogHeight = Math.min(estimatedHeight, vh - pad * 2)
	const halfH = dialogHeight / 2

	const minTop = offsetTop + pad + halfH
	const maxTop = offsetTop + vh - pad - halfH

	const top = maxTop <= minTop ? offsetTop + vh / 2 : minTop + Math.random() * (maxTop - minTop)

	return {
		top: `${Math.round(top)}px`,
		left: '50%'
	}
}

/** 사원 — 금일 모집 현황 + 신청 / 자리·예비 선택 취소 */
function TodayRecruitmentPanel({ activeEmployees, today, nowIso }: TodayRecruitmentPanelProps) {
	const [applyState, setApplyState] = useState<ApplyRecruitmentState>(applyInitialState)
	const [withdrawState, setWithdrawState] = useState<WithdrawRecruitmentState>(withdrawInitialState)
	const [verifyPasswordState, setVerifyPasswordState] =
		useState<VerifyWithdrawPasswordState>(verifyPasswordInitialState)
	const [applyPending, startApplyTransition] = useTransition()
	const [withdrawPending, startWithdrawTransition] = useTransition()
	const [verifyPending, startVerifyTransition] = useTransition()
	const [employeeId, setEmployeeId] = useState('')
	const [cancelPassword, setCancelPassword] = useState('')
	const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | null>(null)
	const [passwordDialogOpen, setPasswordDialogOpen] = useState(false)
	const [withdrawPassword, setWithdrawPassword] = useState('')
	/** 비밀번호 검증 통과 후 취소 API에 재사용 */
	const [verifiedPassword, setVerifiedPassword] = useState('')
	const [applyConfirmOpen, setApplyConfirmOpen] = useState(false)
	const [withdrawConfirmOpen, setWithdrawConfirmOpen] = useState(false)
	const [applyDialogPosition, setApplyDialogPosition] = useState<DialogPosition>(CENTER_DIALOG_POSITION)
	const [applyDrawerOpen, setApplyDrawerOpen] = useState(false)
	const [applyDrawerContainer, setApplyDrawerContainer] = useState<HTMLDivElement | null>(null)
	const [nowMs, setNowMs] = useState(() => new Date(nowIso).getTime())

	const takenIds = useMemo(() => new Set(today?.members.map((member) => member.employeeId) ?? []), [today])
	const eligibleEmployees = activeEmployees.filter((employee) => !takenIds.has(employee.id))

	const opensAtMs = today ? toDate(today.recruitment.opensAt).getTime() : 0
	const isOpen = Boolean(today && nowMs >= opensAtMs)
	const isFull = Boolean(today && today.openSlots <= 0)
	const canApply = Boolean(today && isOpen && employeeId && getCancelPasswordError(cancelPassword) === null)
	const canSubmitWithdrawPassword = withdrawPassword.length > 0
	const pending = applyPending || withdrawPending || verifyPending

	const selectedMember = today?.members.find((member) => member.employeeId === selectedEmployeeId) ?? null
	const selectedIsFixed = selectedMember?.role === 'fixed'
	const selectedCanWithdraw = selectedMember?.role === 'applied' || selectedMember?.role === 'waitlisted'

	function handleApplySubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()

		if (!canApply) {
			return
		}

		setApplyDialogPosition(pickRandomDialogPosition())
		setApplyConfirmOpen(true)
	}

	function handleApply() {
		if (!today) {
			return
		}

		const formData = new FormData()
		formData.set('recruitmentId', String(today.recruitment.id))
		formData.set('employeeId', employeeId)
		formData.set('cancelPassword', cancelPassword)

		startApplyTransition(async () => {
			const result = await applyRecruitmentAction(applyState, formData)

			setApplyConfirmOpen(false)

			if (result.ok && result.message) {
				toast.success(result.message)
				setEmployeeId('')
				setCancelPassword('')
				setApplyDrawerOpen(false)
				setApplyState(result)
				return
			}

			setApplyState(result)

			if (result.error) {
				toast.error(result.error)
			}
		})
	}

	function handleSelectEmployee(nextEmployeeId: number) {
		setSelectedEmployeeId((current) => (current === nextEmployeeId ? null : nextEmployeeId))
	}

	function handleOpenPasswordDialog() {
		if (!selectedCanWithdraw) {
			return
		}

		setWithdrawPassword('')
		setVerifyPasswordState(verifyPasswordInitialState)
		setPasswordDialogOpen(true)
	}

	function closePasswordDialog() {
		if (verifyPending) {
			return
		}

		setPasswordDialogOpen(false)
		setWithdrawPassword('')
		setVerifyPasswordState(verifyPasswordInitialState)
	}

	function handleVerifyPasswordSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()

		if (!today || !selectedMember || !canSubmitWithdrawPassword) {
			return
		}

		const formData = new FormData()
		formData.set('recruitmentId', String(today.recruitment.id))
		formData.set('employeeId', String(selectedMember.employeeId))
		formData.set('cancelPassword', withdrawPassword)

		startVerifyTransition(async () => {
			const result = await verifyWithdrawPasswordAction(verifyPasswordState, formData)

			if (result.ok) {
				setVerifiedPassword(withdrawPassword)
				setPasswordDialogOpen(false)
				setWithdrawPassword('')
				setVerifyPasswordState(verifyPasswordInitialState)
				setWithdrawConfirmOpen(true)
				return
			}

			setVerifyPasswordState(result)

			if (result.error) {
				toast.error(result.error)
			}
		})
	}

	function handleWithdraw() {
		if (!today || !selectedMember || !verifiedPassword) {
			return
		}

		const formData = new FormData()
		formData.set('recruitmentId', String(today.recruitment.id))
		formData.set('employeeId', String(selectedMember.employeeId))
		formData.set('cancelPassword', verifiedPassword)

		startWithdrawTransition(async () => {
			const result = await withdrawRecruitmentAction(withdrawState, formData)

			setWithdrawConfirmOpen(false)
			setVerifiedPassword('')

			if (result.ok && result.message) {
				toast.success(result.message)
				setSelectedEmployeeId(null)
				setWithdrawState(result)
				return
			}

			setWithdrawState(result)

			if (result.error) {
				toast.error(result.error)
			}
		})
	}

	// 모집 오픈 시각 판정용. 서버 데이터 갱신은 LiveRefresh가 담당
	useEffect(() => {
		const tick = window.setInterval(() => {
			setNowMs(Date.now())
		}, 1000)

		return () => {
			window.clearInterval(tick)
		}
	}, [])

	// 실시간 갱신으로 멤버가 사라지면 선택·다이얼로그 정리
	if (
		selectedEmployeeId !== null &&
		(!today || !today.members.some((member) => member.employeeId === selectedEmployeeId))
	) {
		setSelectedEmployeeId(null)
		setPasswordDialogOpen(false)
		setWithdrawConfirmOpen(false)
		setVerifiedPassword('')
		setWithdrawPassword('')
	}

	if (!today) {
		return <p className="text-muted-foreground text-sm">모집공고가 존재하지 않습니다. 대표에게 문의해주세요.</p>
	}

	const opensLabel = formatKstDateTime(today.recruitment.opensAt)
	const applyTarget = activeEmployees.find((employee) => String(employee.id) === employeeId) ?? null
	const statusMessage = getApplyStatusMessage({
		isOpen,
		isFull,
		opensLabel,
		openSlots: today.openSlots,
		waitlistedCount: today.waitlistedCount
	})
	const statusClassName = getApplyStatusClassName(isOpen, isFull)
	const entryCtaLabel = getApplyEntryCtaLabel({ isOpen, isFull, opensLabel })

	const selectionActions = selectedMember ? (
		selectedIsFixed ? (
			<p className="text-muted-foreground text-center">우대 멤버는 직접 취소가 불가합니다. 관리자에게 문의해주세요.</p>
		) : selectedCanWithdraw ? (
			<>
				<span>
					<span className="font-medium">{selectedMember.employeeName}</span>
					<span className="text-muted-foreground"> ({RECRUITMENT_MEMBER_ROLE_LABELS[selectedMember.role]}) 선택됨</span>
				</span>
				<Button type="button" variant="destructive" size="sm" disabled={pending} onClick={handleOpenPasswordDialog}>
					신청 취소
				</Button>
				<Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => setSelectedEmployeeId(null)}>
					선택 해제
				</Button>
			</>
		) : null
	) : (
		<span className="text-muted-foreground">취소를 원하면 자리 배치도나 예비 명단에서 닉네임을 선택해 주세요.</span>
	)

	const applyFormProps = {
		recruitmentId: today.recruitment.id,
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
		onEmployeeIdChange: setEmployeeId,
		onCancelPasswordChange: setCancelPassword,
		onSubmit: handleApplySubmit
	} satisfies Omit<ApplyFormFieldsProps, 'idPrefix' | 'statusHint' | 'selectPortalContainer'>

	return (
		<>
			{/* md 미만: 상단 CTA → Drawer. 오픈 전에도 사원·비밀번호 사전 설정 가능 (제출은 canApply로 막음) */}
			<div className="mb-6 flex flex-col gap-3 md:hidden">
				<p className={statusClassName}>{statusMessage}</p>
				<Button type="button" disabled={pending} onClick={() => setApplyDrawerOpen(true)}>
					{entryCtaLabel}
				</Button>
			</div>

			{/* md+: 현황 | 신청. 모바일은 현황만 */}
			<div className="flex flex-col gap-10 md:grid md:grid-cols-[minmax(0,1fr)_auto_22rem] md:gap-6">
				<div className="md:bg-muted/40 md:rounded-xl md:p-6">
					<RecruitmentStatusPanel
						detail={today}
						onSelectEmployee={handleSelectEmployee}
						selectedEmployeeId={selectedEmployeeId}
						selectDisabled={pending}
						selectionActions={selectionActions}
					/>
				</div>

				<Separator orientation="vertical" className="hidden md:block" />

				<section className="md:bg-muted/40 hidden w-full flex-col gap-4 md:sticky md:top-4 md:flex md:self-start md:rounded-xl md:p-6">
					<h2 className="text-lg font-semibold tracking-tight">신청</h2>
					<ApplyFormFields
						idPrefix="desktop"
						statusHint={<p className={statusClassName}>{statusMessage}</p>}
						{...applyFormProps}
					/>
				</section>
			</div>

			<Drawer
				open={applyDrawerOpen}
				onOpenChange={(open) => {
					if (!open && applyPending) {
						return
					}

					setApplyDrawerOpen(open)
				}}
			>
				<DrawerContent ref={setApplyDrawerContainer}>
					<DrawerHeader className="text-left">
						<DrawerTitle>신청</DrawerTitle>
						<DrawerDescription className="whitespace-pre-line">{statusMessage}</DrawerDescription>
					</DrawerHeader>
					<div className="overflow-y-auto overscroll-contain px-4 pb-6" data-base-ui-swipe-ignore="">
						<ApplyFormFields idPrefix="mobile" selectPortalContainer={applyDrawerContainer} {...applyFormProps} />
					</div>
				</DrawerContent>
			</Drawer>

			<AlertDialog
				open={applyConfirmOpen}
				onOpenChange={(open) => {
					if (!open && !applyPending) {
						setApplyConfirmOpen(false)
					}
				}}
			>
				<AlertDialogContent
					className="max-w-[min(100vw-2rem,24rem)] data-[size=default]:max-w-[min(100vw-2rem,24rem)] data-[size=default]:sm:max-w-xl"
					style={{
						top: applyDialogPosition.top,
						left: applyDialogPosition.left
					}}
				>
					<AlertDialogHeader>
						<AlertDialogTitle>
							{applyTarget ? `${applyTarget.name} 님으로 ${isFull ? '예비 신청' : '신청'}할까요?` : '신청 확인'}
						</AlertDialogTitle>
						<AlertDialogDescription className="w-full">
							{isFull
								? '정원이 마감되어 예비번호가 부여됩니다. 확인을 누르면 신청이 완료됩니다.'
								: '확인을 누르면 신청이 완료되어 자리에 배치됩니다.'}
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter className="flex-row justify-end">
						<AlertDialogCancel disabled={applyPending}>닫기</AlertDialogCancel>
						<AlertDialogAction type="button" disabled={applyPending} onClick={handleApply}>
							{applyPending ? <Spinner /> : isFull ? '예비 신청하기' : '신청하기'}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>

			<Dialog
				open={passwordDialogOpen}
				onOpenChange={(open) => {
					if (!open) {
						closePasswordDialog()
					}
				}}
			>
				<DialogContent className="sm:max-w-md" showCloseButton={!verifyPending}>
					<form onSubmit={handleVerifyPasswordSubmit} className="flex flex-col gap-6">
						<DialogHeader>
							<DialogTitle>{selectedMember ? `${selectedMember.employeeName} 님 신청 취소` : '신청 취소'}</DialogTitle>
							<DialogDescription>신청할 때 등록한 취소 비밀번호를 입력해 주세요.</DialogDescription>
						</DialogHeader>

						<div className="flex flex-col gap-2">
							<Label htmlFor="withdraw-cancel-password">취소 비밀번호</Label>
							<Input
								id="withdraw-cancel-password"
								name="cancelPassword"
								type="password"
								autoComplete="current-password"
								value={withdrawPassword}
								maxLength={CANCEL_PASSWORD_MAX}
								disabled={verifyPending}
								onChange={(event) => setWithdrawPassword(event.target.value)}
								aria-invalid={verifyPasswordState.field === 'cancelPassword' ? true : undefined}
								placeholder="신청 시 만든 비밀번호"
								autoFocus
							/>
						</div>

						<DialogFooter className="flex flex-row gap-2">
							<Button
								type="button"
								variant="outline"
								disabled={verifyPending}
								onClick={closePasswordDialog}
								className="flex-1"
							>
								닫기
							</Button>
							<Button type="submit" disabled={!canSubmitWithdrawPassword || verifyPending} className="flex-1">
								{verifyPending ? (
									<>
										확인 중
										<Spinner />
									</>
								) : (
									'비밀번호 확인'
								)}
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>

			<AlertDialog
				open={withdrawConfirmOpen}
				onOpenChange={(open) => {
					if (!open && !withdrawPending) {
						setWithdrawConfirmOpen(false)
						setVerifiedPassword('')
					}
				}}
			>
				<AlertDialogContent className="data-[size=default]:max-w-sm data-[size=default]:sm:max-w-xl">
					<AlertDialogHeader>
						<AlertDialogTitle>
							{selectedMember ? `${selectedMember.employeeName} 님의 신청을 취소할까요?` : '신청 취소'}
						</AlertDialogTitle>
						<AlertDialogDescription className="w-full">
							{selectedMember?.role === 'waitlisted'
								? '예비 신청이 취소되며, 이후 순번이 자동으로 당겨집니다.'
								: '신청이 취소되면 예비 멤버가 자동으로 승격됩니다.'}
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel disabled={withdrawPending}>닫기</AlertDialogCancel>
						<AlertDialogAction type="button" variant="destructive" disabled={withdrawPending} onClick={handleWithdraw}>
							{withdrawPending ? <Spinner /> : '취소하기'}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	)
}

export default TodayRecruitmentPanel
