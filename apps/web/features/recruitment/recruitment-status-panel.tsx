'use client'

import { Card, CardContent } from '@shared/ui/card'
import { cn } from '@shared/ui/utils'
import { type ReactNode } from 'react'

import SeatLayoutView from '@/features/recruitment/seat-layout-view'
import { formatKstDateTime } from '@/libs/kst-date'
import type { TodayRecruitmentDetail } from '@/libs/recruitment.server'
import { getWaitlistNumber } from '@/libs/recruitment-constants'

type RecruitmentStatusPanelProps = {
	detail: TodayRecruitmentDetail
	/** 주어지면 자리·예비를 클릭해 선택할 수 있다 (사원 취소용) */
	onSelectEmployee?: (employeeId: number) => void
	selectedEmployeeId?: number | null
	selectDisabled?: boolean
	/** 선택 영역 아래 액션(안내·취소 버튼 등). 선택 위치에 맞춰 배치 */
	selectionActions?: ReactNode
}

type InfoFieldProps = {
	label: string
	value: string
	className?: string
	muted?: boolean
}

/** 공고 메타 한 칸. 위 라벨, 아래 값 */
function InfoField({ label, value, className, muted = false }: InfoFieldProps) {
	return (
		<Card size="sm" className={cn('gap-2', className)}>
			<CardContent className="flex flex-col gap-1">
				<p className="text-muted-foreground text-xs font-medium">{label}</p>
				<p className={cn('font-medium whitespace-pre-wrap', muted && 'text-muted-foreground font-normal')}>{value}</p>
			</CardContent>
		</Card>
	)
}

/** 공고 현황(메타·자리배치·예비). 선택 props가 있으면 사원 취소용으로 동작 */
function RecruitmentStatusPanel({
	detail,
	onSelectEmployee,
	selectedEmployeeId = null,
	selectDisabled = false,
	selectionActions
}: RecruitmentStatusPanelProps) {
	const { recruitment, waitlistedMembers, layout, openSlots, fixedCount } = detail
	const recruitSlots = Math.max(0, recruitment.capacity - fixedCount)
	const description = recruitment.description?.trim()
	const selectable = Boolean(onSelectEmployee)
	// 예비에서 고른 경우에만 액션을 예비 섹션 아래에 둔다
	const selectedIsWaitlisted = Boolean(
		selectedEmployeeId && waitlistedMembers.some((member) => member.employeeId === selectedEmployeeId)
	)

	return (
		<div className="flex w-full flex-col gap-8">
			<section className="flex flex-col gap-3">
				<h2 className="text-lg font-semibold tracking-tight">공고 정보</h2>
				<div className="grid grid-cols-2 gap-3">
					<InfoField label="시작시간" value={formatKstDateTime(recruitment.startsAt)} />
					<InfoField label="모집시간" value={formatKstDateTime(recruitment.opensAt)} />
					<InfoField
						className="col-span-2"
						label="모집인원"
						value={`총 ${recruitment.capacity}명 (우대 ${fixedCount} · 모집 ${recruitSlots} · 잔여 ${openSlots})`}
					/>
					<InfoField
						className="col-span-2"
						label="내용"
						value={description || '설명이 없습니다.'}
						muted={!description}
					/>
				</div>
			</section>

			<section className="flex flex-col gap-3">
				<h2 className="text-lg font-semibold tracking-tight">자리 배치도</h2>
				<SeatLayoutView
					layout={layout}
					onSelectEmployee={onSelectEmployee}
					selectedEmployeeId={selectedEmployeeId}
					selectDisabled={selectDisabled}
				/>
				{selectionActions && !selectedIsWaitlisted ? (
					<div className="flex min-h-9 flex-wrap items-center justify-center gap-3 text-sm">{selectionActions}</div>
				) : null}
			</section>

			<section className="flex flex-col gap-3">
				<h2 className="text-lg font-semibold tracking-tight">예비 명단</h2>
				{waitlistedMembers.length === 0 ? (
					<Card size="sm" className="bg-transparent shadow-none">
						<CardContent>
							<p className="text-muted-foreground">예비 신청자가 없습니다.</p>
						</CardContent>
					</Card>
				) : (
					<ul className={cn('flex flex-col', selectable ? 'divide-y rounded-md border' : 'gap-2')}>
						{waitlistedMembers.map((member) => {
							const waitlistNumber = getWaitlistNumber(member.seatOrder, recruitment.capacity, member.role)
							const selected = member.employeeId === selectedEmployeeId

							if (selectable && onSelectEmployee) {
								return (
									<li key={member.id}>
										<button
											type="button"
											disabled={selectDisabled}
											aria-pressed={selected}
											onClick={() => onSelectEmployee(member.employeeId)}
											className={cn(
												'flex w-full cursor-pointer items-center gap-3 px-3 py-2 text-left text-sm outline-none',
												'hover:bg-muted focus-visible:ring-ring/50 focus-visible:ring-3',
												'disabled:cursor-not-allowed disabled:opacity-50',
												selected && 'bg-muted ring-primary ring-2 ring-inset'
											)}
										>
											<span className="text-muted-foreground text-xs font-medium">예비 {waitlistNumber}번</span>
											<span className="font-medium">{member.employeeName}</span>
										</button>
									</li>
								)
							}

							return (
								<li key={member.id}>
									<Card size="sm" className="bg-transparent shadow-none">
										<CardContent className="flex items-center gap-3">
											<span className="text-muted-foreground text-xs font-medium">예비 {waitlistNumber}번</span>
											<span className="font-medium">{member.employeeName}</span>
										</CardContent>
									</Card>
								</li>
							)
						})}
					</ul>
				)}
				{selectionActions && selectedIsWaitlisted ? (
					<div className="flex min-h-9 flex-wrap items-center justify-center gap-3 text-sm">{selectionActions}</div>
				) : null}
			</section>
		</div>
	)
}

export default RecruitmentStatusPanel
