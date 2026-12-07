import { Card, CardContent } from '@shared/ui/card'
import { cn } from '@shared/ui/utils'

import SeatLayoutView from '@/features/recruitment/seat-layout-view'
import { formatKstDateTime } from '@/libs/kst-date'
import type { TodayRecruitmentDetail } from '@/libs/recruitment.server'
import { getWaitlistNumber } from '@/libs/recruitment-constants'

type RecruitmentStatusPanelProps = {
	detail: TodayRecruitmentDetail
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

/** 공고 현황(메타·자리배치·예비) */
function RecruitmentStatusPanel({ detail }: RecruitmentStatusPanelProps) {
	const { recruitment, waitlistedMembers, layout, openSlots, fixedCount } = detail
	const recruitSlots = Math.max(0, recruitment.capacity - fixedCount)
	const description = recruitment.description?.trim()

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
				<SeatLayoutView layout={layout} />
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
					<ul className="flex flex-col gap-2">
						{waitlistedMembers.map((member) => {
							const waitlistNumber = getWaitlistNumber(member.seatOrder, recruitment.capacity, member.role)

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
			</section>
		</div>
	)
}

export default RecruitmentStatusPanel
