'use client'

import { Badge } from '@shared/ui/badge'
import { Button } from '@shared/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@shared/ui/table'
import { cn } from '@shared/ui/utils'
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from 'lucide-react'
import { type ReactNode, useState } from 'react'

import { EMPLOYEE_STATUS_LABELS, type EmployeeStatus } from '@/libs/employee-constants'
import type { EmployeeRecruitmentStats } from '@/libs/recruitment-stats'

type DashboardStatsTableProps = {
	stats: EmployeeRecruitmentStats[]
}

type SortKey = 'name' | 'seatedCount' | 'waitlistedCount' | 'preferredCount'
type SortDirection = 'asc' | 'desc'

type SortState = {
	key: SortKey
	direction: SortDirection
}

function compareName(a: EmployeeRecruitmentStats, b: EmployeeRecruitmentStats) {
	return a.name.localeCompare(b.name, 'ko')
}

/** 기본은 사원 명단 순서. 정렬 시 동점이면 이름 오름차순 */
function sortStats(stats: EmployeeRecruitmentStats[], sort: SortState | null) {
	if (!sort) {
		return [...stats].sort((a, b) => a.listOrder - b.listOrder || a.employeeId - b.employeeId)
	}

	const { direction, key } = sort
	const directionFactor = direction === 'asc' ? 1 : -1

	return [...stats].sort((a, b) => {
		if (key === 'name') {
			return compareName(a, b) * directionFactor
		}

		const countDiff = (a[key] - b[key]) * directionFactor
		if (countDiff !== 0) return countDiff
		return compareName(a, b)
	})
}

type SortableHeadProps = {
	label: ReactNode
	sortKey: SortKey
	sort: SortState | null
	onSort: (sortKey: SortKey) => void
	align?: 'left' | 'right'
}

function SortableHead({ label, sortKey, sort, onSort, align = 'left' }: SortableHeadProps) {
	const isActive = sort?.key === sortKey
	const direction = isActive ? sort.direction : null
	const ariaSort = direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none'

	return (
		<TableHead aria-sort={ariaSort} className={align === 'right' ? 'text-right' : undefined}>
			<div className={cn('-ml-2 inline-flex items-center', align === 'right' && 'ml-0 flex w-full justify-end')}>
				<Button
					type="button"
					variant="ghost"
					size="sm"
					className="h-8 gap-1 px-2 font-medium"
					onClick={() => onSort(sortKey)}
				>
					{label}
					{direction === 'asc' ? (
						<ArrowUpIcon className="text-foreground size-3.5" />
					) : direction === 'desc' ? (
						<ArrowDownIcon className="text-foreground size-3.5" />
					) : (
						<ArrowUpDownIcon className="text-muted-foreground size-3.5" />
					)}
				</Button>
			</div>
		</TableHead>
	)
}

function statusBadgeVariant(status: EmployeeStatus) {
	if (status === 'active') return 'success' as const
	if (status === 'absent') return 'warning' as const
	return 'destructive' as const
}

/** 관리자 대시보드 — 사원별 본인원·예비·우대 최종 선정 횟수 */
function DashboardStatsTable({ stats }: DashboardStatsTableProps) {
	const [sort, setSort] = useState<SortState | null>(null)
	const sortedStats = sortStats(stats, sort)

	function handleSort(key: SortKey) {
		setSort((prev) => {
			if (prev?.key !== key) return { key, direction: key === 'name' ? 'asc' : 'desc' }
			if (prev.direction === 'desc') return { key, direction: 'asc' }
			if (prev.direction === 'asc' && key !== 'name') return { key, direction: 'desc' }
			return null
		})
	}

	return (
		<div className="relative min-h-0 w-full flex-1">
			<Table containerClassName="absolute inset-0 overflow-auto rounded-md border border-border">
				<TableHeader sticky className="[&_tr]:border-border/40 [&>tr>th]:bg-background">
					<TableRow className="border-border/40 hover:bg-transparent">
						<TableHead className="w-16">번호</TableHead>
						<SortableHead label="이름" sortKey="name" sort={sort} onSort={handleSort} />
						<TableHead>상태</TableHead>
						<SortableHead label="본인원" sortKey="seatedCount" sort={sort} onSort={handleSort} align="right" />
						<SortableHead label="예비" sortKey="waitlistedCount" sort={sort} onSort={handleSort} align="right" />
						<SortableHead label="우대" sortKey="preferredCount" sort={sort} onSort={handleSort} align="right" />
					</TableRow>
				</TableHeader>
				<TableBody>
					{sortedStats.length === 0 ? (
						<TableRow className="border-border/40">
							<TableCell colSpan={6} className="text-muted-foreground h-48 text-center">
								등록된 사원이 없습니다.
							</TableCell>
						</TableRow>
					) : (
						sortedStats.map((row, index) => {
							const { employeeId, name, preferredCount, seatedCount, status, waitlistedCount } = row

							return (
								<TableRow key={employeeId} className="border-border/40">
									<TableCell className="tabular-nums">{index + 1}</TableCell>
									<TableCell className="font-medium">{name}</TableCell>
									<TableCell>
										<Badge variant={statusBadgeVariant(status)}>{EMPLOYEE_STATUS_LABELS[status]}</Badge>
									</TableCell>
									<TableCell className="text-right tabular-nums">{seatedCount}</TableCell>
									<TableCell className="text-right tabular-nums">{waitlistedCount}</TableCell>
									<TableCell className="text-right">
										{preferredCount > 0 ? (
											<Badge variant="info">{preferredCount}</Badge>
										) : (
											<span className={cn('text-muted-foreground tabular-nums')}>0</span>
										)}
									</TableCell>
								</TableRow>
							)
						})
					)}
				</TableBody>
			</Table>
		</div>
	)
}

export default DashboardStatsTable
export type { DashboardStatsTableProps }
