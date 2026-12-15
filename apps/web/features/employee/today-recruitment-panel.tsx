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
import { Input } from '@shared/ui/input'
import { Label } from '@shared/ui/label'
import { Separator } from '@shared/ui/separator'
import { toast } from '@shared/ui/sonner'
import { Spinner } from '@shared/ui/spinner'
import { type FormEvent, useEffect, useMemo, useState, useTransition } from 'react'

import {
	applyRecruitmentAction,
	type ApplyRecruitmentState,
	withdrawRecruitmentAction,
	type WithdrawRecruitmentState
} from '@/app/employee/actions'
import RecruitmentStatusPanel from '@/features/recruitment/recruitment-status-panel'
import { CANCEL_PASSWORD_MAX, CANCEL_PASSWORD_MIN } from '@/libs/cancel-password'
import type { Employee } from '@/libs/employees.server'
import { formatKstDateTime, toDate } from '@/libs/kst-date'
import type { TodayRecruitmentDetail } from '@/libs/recruitment.server'
import { RECRUITMENT_MEMBER_ROLE_LABELS } from '@/libs/recruitment-constants'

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
	// AlertDialogContent 높이 대략치 (제목·설명·버튼)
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

/** 사원 — 금일 모집공고 + 신청/예비/취소  */
function TodayRecruitmentPanel({ activeEmployees, today, nowIso }: TodayRecruitmentPanelProps) {
	const [applyState, setApplyState] = useState<ApplyRecruitmentState>(applyInitialState)
	const [withdrawState, setWithdrawState] = useState<WithdrawRecruitmentState>(withdrawInitialState)
	const [applyPending, startApplyTransition] = useTransition()
	const [withdrawPending, startWithdrawTransition] = useTransition()
	const [employeeId, setEmployeeId] = useState('')
	const [cancelPassword, setCancelPassword] = useState('')
	const [withdrawEmployeeId, setWithdrawEmployeeId] = useState('')
	const [withdrawPassword, setWithdrawPassword] = useState('')
	const [applyConfirmOpen, setApplyConfirmOpen] = useState(false)
	const [withdrawConfirmOpen, setWithdrawConfirmOpen] = useState(false)
	const [applyDialogPosition, setApplyDialogPosition] = useState<DialogPosition>(CENTER_DIALOG_POSITION)
	const [nowMs, setNowMs] = useState(() => new Date(nowIso).getTime())

	const takenIds = useMemo(() => new Set(today?.members.map((member) => member.employeeId) ?? []), [today])

	const eligibleEmployees = activeEmployees.filter((employee) => !takenIds.has(employee.id))
	// 신청·예비만 사원 취소 가능. 우대 멤버는 관리자 강제 취소
	const withdrawableEmployees = activeEmployees.filter((employee) => {
		const member = today?.members.find((item) => item.employeeId === employee.id)
		return member?.role === 'applied' || member?.role === 'waitlisted'
	})

	const opensAtMs = today ? toDate(today.recruitment.opensAt).getTime() : 0
	const isOpen = Boolean(today && nowMs >= opensAtMs)
	const isFull = Boolean(today && today.openSlots <= 0)
	const hasCancelPassword = cancelPassword.length >= CANCEL_PASSWORD_MIN && cancelPassword.length <= CANCEL_PASSWORD_MAX
	const canApply = Boolean(today && isOpen && employeeId && hasCancelPassword)
	const canWithdraw = Boolean(today && withdrawEmployeeId && withdrawPassword.length > 0)
	const pending = applyPending || withdrawPending

	/** 신청 폼 제출 → 확인 다이얼로그만 연다 */
	function handleApplySubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()

		if (!canApply) {
			return
		}

		setApplyDialogPosition(pickRandomDialogPosition())
		setApplyConfirmOpen(true)
	}

	/** 다이얼로그 확인 후 실제 신청 */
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
				setApplyState(result)
				return
			}

			setApplyState(result)

			if (result.error) {
				toast.error(result.error)
			}
		})
	}

	/** 취소 폼 제출 → 바로 처리하지 않고 확인 다이얼로그만 연다 */
	function handleWithdrawSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()

		if (!canWithdraw) {
			return
		}

		setWithdrawConfirmOpen(true)
	}

	/** 다이얼로그 확인 후 취소 · 이탈 처리 */
	function handleWithdraw() {
		if (!today) {
			return
		}

		const formData = new FormData()
		formData.set('recruitmentId', String(today.recruitment.id))
		formData.set('employeeId', withdrawEmployeeId)
		formData.set('cancelPassword', withdrawPassword)

		startWithdrawTransition(async () => {
			const result = await withdrawRecruitmentAction(withdrawState, formData)

			setWithdrawConfirmOpen(false)

			if (result.ok && result.message) {
				toast.success(result.message)
				setWithdrawEmployeeId('')
				setWithdrawPassword('')
				setWithdrawState(result)
				return
			}

			setWithdrawState(result)

			if (result.error) {
				toast.error(result.error)
			}
		})
	}

	// 모집 오픈 시각 판정용 현재 시각 갱신 (서버 데이터 갱신은 LiveRefresh가 담당)
	useEffect(() => {
		const tick = window.setInterval(() => {
			setNowMs(Date.now())
		}, 1000)

		return () => {
			window.clearInterval(tick)
		}
	}, [])

	if (!today) {
		return <p className="text-muted-foreground text-sm">모집공고가 존재하지 않습니다. 대표에게 문의해주세요.</p>
	}

	const opensLabel = formatKstDateTime(today.recruitment.opensAt)
	// 확인 다이얼로그에 표시할 신청·취소 대상
	const applyTarget = activeEmployees.find((employee) => String(employee.id) === employeeId) ?? null
	const withdrawTarget = activeEmployees.find((employee) => String(employee.id) === withdrawEmployeeId) ?? null
	const withdrawTargetMember = today.members.find((member) => String(member.employeeId) === withdrawEmployeeId) ?? null

	return (
		<div className="flex flex-col gap-10">
			<section className="flex w-full flex-col gap-4">
				<h2 className="text-lg font-semibold tracking-tight">신청</h2>

				{!isOpen ? (
					<p className="text-muted-foreground text-sm">아직 오픈되지 않았습니다. (오픈 시간 : {opensLabel})</p>
				) : isFull ? (
					<p className="text-destructive text-sm font-semibold">
						정원이 마감되었습니다. 신청 시 예비번호가 부여됩니다. (예비 {today.waitlistedCount}명)
					</p>
				) : (
					<p className="text-muted-foreground text-sm">
						지금 바로 신청하세요!! (남은 자리 <span className="text-foreground font-semibold">{today.openSlots}</span>{' '}
						명)
					</p>
				)}

				<form onSubmit={handleApplySubmit} className="flex flex-col gap-4">
					<input type="hidden" name="recruitmentId" value={today.recruitment.id} />

					<div className="flex flex-col gap-2">
						<Label htmlFor="apply-employee">사원 선택</Label>
						<select
							id="apply-employee"
							name="employeeId"
							value={employeeId}
							disabled={pending || eligibleEmployees.length === 0}
							onChange={(event) => setEmployeeId(event.target.value)}
							aria-invalid={applyState.field === 'employeeId' ? true : undefined}
							className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-9 rounded-md border px-3 text-sm outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50"
						>
							<option value="">사원을 선택해 주세요</option>
							{eligibleEmployees.map((employee) => (
								<option key={employee.id} value={employee.id}>
									{employee.name}
								</option>
							))}
						</select>
					</div>

					<div className="flex flex-col gap-2">
						<Label htmlFor="apply-cancel-password">취소 비밀번호</Label>
						<Input
							id="apply-cancel-password"
							name="cancelPassword"
							type="password"
							autoComplete="new-password"
							value={cancelPassword}
							maxLength={CANCEL_PASSWORD_MAX}
							disabled={pending}
							onChange={(event) => setCancelPassword(event.target.value)}
							aria-invalid={applyState.field === 'cancelPassword' ? true : undefined}
							placeholder={`${CANCEL_PASSWORD_MIN}~${CANCEL_PASSWORD_MAX}자`}
						/>
						<p className="text-muted-foreground text-xs">
							신청 후 취소할 때 사용합니다. 다른 사람에게 알려주지 마세요.
						</p>
					</div>

					<Button type="submit" disabled={!canApply || pending}>
						{applyPending ? (
							<>
								신청 중
								<Spinner />
							</>
						) : !isOpen ? (
							`오픈 대기 (${opensLabel})`
						) : isFull ? (
							'예비 신청하기'
						) : (
							'신청하기'
						)}
					</Button>
				</form>
			</section>

			<section className="flex w-full flex-col gap-4">
				<h2 className="text-lg font-semibold tracking-tight">취소 신청</h2>
				<p className="text-muted-foreground text-sm">신청을 취소합니다. 신청할 때 등록한 비밀번호가 필요합니다.</p>

				<form onSubmit={handleWithdrawSubmit} className="flex flex-col gap-4">
					<div className="flex flex-col gap-2">
						<Label htmlFor="withdraw-employee">사원 선택</Label>
						<select
							id="withdraw-employee"
							name="employeeId"
							value={withdrawEmployeeId}
							disabled={pending || withdrawableEmployees.length === 0}
							onChange={(event) => setWithdrawEmployeeId(event.target.value)}
							aria-invalid={withdrawState.field === 'employeeId' ? true : undefined}
							className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-9 rounded-md border px-3 text-sm outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50"
						>
							<option value="">선택해 주세요</option>
							{withdrawableEmployees.map((employee) => {
								const member = today.members.find((item) => item.employeeId === employee.id)
								const roleLabel = member ? RECRUITMENT_MEMBER_ROLE_LABELS[member.role] : null

								return (
									<option key={employee.id} value={employee.id}>
										{roleLabel ? `${employee.name} (${roleLabel})` : employee.name}
									</option>
								)
							})}
						</select>
					</div>

					<div className="flex flex-col gap-2">
						<Label htmlFor="withdraw-cancel-password">취소 비밀번호</Label>
						<Input
							id="withdraw-cancel-password"
							name="cancelPassword"
							type="password"
							autoComplete="current-password"
							value={withdrawPassword}
							maxLength={CANCEL_PASSWORD_MAX}
							disabled={pending}
							onChange={(event) => setWithdrawPassword(event.target.value)}
							aria-invalid={withdrawState.field === 'cancelPassword' ? true : undefined}
							placeholder="신청 시 만든 비밀번호"
						/>
					</div>

					<Button type="submit" variant="destructive" disabled={!canWithdraw || pending}>
						{withdrawPending ? (
							<>
								취소 중
								<Spinner />
							</>
						) : (
							'취소하기'
						)}
					</Button>
				</form>
			</section>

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

			<AlertDialog
				open={withdrawConfirmOpen}
				onOpenChange={(open) => {
					if (!open && !withdrawPending) {
						setWithdrawConfirmOpen(false)
					}
				}}
			>
				<AlertDialogContent className="data-[size=default]:max-w-sm data-[size=default]:sm:max-w-xl">
					<AlertDialogHeader>
						<AlertDialogTitle>
							{withdrawTarget ? `${withdrawTarget.name} 님의 신청을 취소할까요?` : '신청 취소'}
						</AlertDialogTitle>
						<AlertDialogDescription className="w-full">
							{withdrawTargetMember?.role === 'waitlisted'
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

			<Separator />

			<RecruitmentStatusPanel detail={today} />
		</div>
	)
}

export default TodayRecruitmentPanel
