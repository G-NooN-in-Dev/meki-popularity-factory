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
import { toast } from '@shared/ui/sonner'
import { Spinner } from '@shared/ui/spinner'
import { useState, useTransition } from 'react'

import { adminWithdrawRecruitmentAction, type AdminWithdrawState } from '@/app/admin/recruitment/actions'
import SeatLayoutView from '@/features/recruitment/seat-layout-view'
import { getWaitlistNumber, RECRUITMENT_MEMBER_ROLE_LABELS } from '@/libs/recruitment-constants'
import type { TodayRecruitmentDetail } from '@/libs/recruitment-types'

const initialState = {
	error: null,
	field: null,
	message: null,
	ok: false
} satisfies AdminWithdrawState

type RecruitmentTodayAdminPanelProps = {
	detail: TodayRecruitmentDetail
}

/** 관리자 — 오늘의 공고 현황. 자리 배치도(상단) → 예비 명단 순이며 두 곳 모두에서 인원 취소 가능 */
function RecruitmentTodayAdminPanel({ detail }: RecruitmentTodayAdminPanelProps) {
	const { recruitment, members, seatedMembers, waitlistedMembers, layout } = detail
	const [pending, startTransition] = useTransition()
	const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | null>(null)
	// 확인 다이얼로그 대상 (좌석 선택 또는 예비 취소 버튼에서 지정)
	const [cancelTargetId, setCancelTargetId] = useState<number | null>(null)

	const selectedMember = members.find((member) => member.employeeId === selectedEmployeeId) ?? null
	const cancelTarget = members.find((member) => member.employeeId === cancelTargetId) ?? null

	function handleSelectSeat(employeeId: number) {
		// 같은 좌석을 다시 누르면 선택 해제
		setSelectedEmployeeId((current) => (current === employeeId ? null : employeeId))
	}

	function handleConfirmCancel() {
		if (!cancelTarget) {
			return
		}

		const formData = new FormData()
		formData.set('recruitmentId', String(recruitment.id))
		formData.set('employeeId', String(cancelTarget.employeeId))

		startTransition(async () => {
			const result = await adminWithdrawRecruitmentAction(initialState, formData)

			setCancelTargetId(null)

			if (result.ok && result.message) {
				toast.success(result.message)
				setSelectedEmployeeId(null)
				return
			}

			if (result.error) {
				toast.error(result.error)
			}
		})
	}

	return (
		<div className="flex flex-col gap-8">
			<section className="flex flex-col gap-3">
				<h3 className="text-base font-semibold tracking-tight">
					자리 배치도{' '}
					<span className="text-muted-foreground text-sm font-normal">
						({seatedMembers.length} / {recruitment.capacity}명)
					</span>
				</h3>
				<SeatLayoutView
					layout={layout}
					onSelectEmployee={handleSelectSeat}
					selectedEmployeeId={selectedEmployeeId}
					selectDisabled={pending}
				/>
				<div className="flex min-h-9 flex-wrap items-center justify-center gap-3 text-sm">
					{selectedMember ? (
						<>
							<span>
								<span className="font-medium">{selectedMember.employeeName}</span>
								<span className="text-muted-foreground">
									{' '}
									({RECRUITMENT_MEMBER_ROLE_LABELS[selectedMember.role]}) 선택됨
								</span>
							</span>
							<Button
								type="button"
								variant="destructive"
								size="sm"
								disabled={pending}
								onClick={() => setCancelTargetId(selectedMember.employeeId)}
							>
								인원 취소
							</Button>
							<Button
								type="button"
								variant="ghost"
								size="sm"
								disabled={pending}
								onClick={() => setSelectedEmployeeId(null)}
							>
								선택 해제
							</Button>
						</>
					) : (
						<span className="text-muted-foreground">취소할 인원의 자리를 선택해 주세요.</span>
					)}
				</div>
			</section>

			<section className="@container flex flex-col gap-3">
				<h3 className="text-base font-semibold tracking-tight">
					예비 명단 <span className="text-muted-foreground text-sm font-normal">({waitlistedMembers.length}명)</span>
				</h3>
				{waitlistedMembers.length === 0 ? (
					<p className="text-muted-foreground text-sm">예비 신청자가 없습니다.</p>
				) : (
					<ul className="flex w-full flex-col gap-2 @xl:grid @xl:grid-cols-2">
						{waitlistedMembers.map((member) => {
							const { employeeId, employeeName, id, role, seatOrder } = member
							return (
								<li key={id} className="flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm">
									<span className="flex min-w-0 items-baseline gap-2">
										<span className="text-muted-foreground shrink-0 text-xs">
											예비 {getWaitlistNumber(seatOrder, recruitment.capacity, role)}번
										</span>
										<span className="truncate font-medium">{employeeName}</span>
									</span>
									<Button
										type="button"
										variant="destructive"
										size="sm"
										disabled={pending}
										onClick={() => setCancelTargetId(employeeId)}
									>
										취소
									</Button>
								</li>
							)
						})}
					</ul>
				)}
			</section>

			<AlertDialog
				open={cancelTarget !== null}
				onOpenChange={(open) => {
					if (!open && !pending) {
						setCancelTargetId(null)
					}
				}}
			>
				<AlertDialogContent className="data-[size=default]:max-w-sm data-[size=default]:sm:max-w-xl">
					<AlertDialogHeader>
						<AlertDialogTitle>
							{cancelTarget ? `${cancelTarget.employeeName} 님을 취소할까요?` : '인원 취소'}
						</AlertDialogTitle>
						<AlertDialogDescription className="w-full">
							{cancelTarget && cancelTarget.role !== 'waitlisted'
								? '본 인원이 취소되면 예비 멤버가 자동으로 승격됩니다.'
								: '다음 순번 멤버가 자동으로 승격됩니다.'}
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel disabled={pending}>닫기</AlertDialogCancel>
						<AlertDialogAction type="button" variant="destructive" disabled={pending} onClick={handleConfirmCancel}>
							{pending ? <Spinner /> : '취소하기'}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	)
}

export default RecruitmentTodayAdminPanel
