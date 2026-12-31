import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@shared/ui/card'

import type { RecruitmentApplyTopEntry } from '@/libs/recruitment-stats'

type DashboardTopRanksProps = {
	weeklyTop: RecruitmentApplyTopEntry[]
	monthlyTop: RecruitmentApplyTopEntry[]
	weeklyRangeLabel: string
	monthlyRangeLabel: string
}

type RankCardProps = {
	title: string
	rangeLabel: string
	entries: RecruitmentApplyTopEntry[]
}

function RankCard({ title, rangeLabel, entries }: RankCardProps) {
	return (
		<Card size="sm" className="gap-3 py-4">
			<CardHeader className="gap-1">
				<CardTitle>{title}</CardTitle>
				<CardDescription>{rangeLabel}</CardDescription>
			</CardHeader>
			<CardContent>
				{entries.length === 0 ? (
					<p className="text-muted-foreground text-sm">해당 기간에 신청 기록이 없습니다.</p>
				) : (
					<ol className="flex flex-col gap-2">
						{entries.map((entry) => {
							const { applyCount, employeeId, name, rank } = entry
							return (
								<li key={employeeId} className="flex items-center justify-between gap-3">
									<span className="flex min-w-0 items-center gap-2">
										<span className="text-muted-foreground w-5 shrink-0 tabular-nums">{rank}</span>
										<span className="truncate font-medium">{name}</span>
									</span>
									<span className="text-muted-foreground shrink-0 tabular-nums">{applyCount}회</span>
								</li>
							)
						})}
					</ol>
				)}
			</CardContent>
		</Card>
	)
}

/** 대시보드 테이블 상단 — 주간·월간 신청 TOP3 */
function DashboardTopRanks({ weeklyTop, monthlyTop, weeklyRangeLabel, monthlyRangeLabel }: DashboardTopRanksProps) {
	return (
		<div className="grid shrink-0 gap-3 md:grid-cols-2">
			<RankCard title="월간 신청 TOP3" rangeLabel={monthlyRangeLabel} entries={monthlyTop} />
			<RankCard title="주간 신청 TOP3" rangeLabel={weeklyRangeLabel} entries={weeklyTop} />
		</div>
	)
}

export default DashboardTopRanks
export type { DashboardTopRanksProps }
