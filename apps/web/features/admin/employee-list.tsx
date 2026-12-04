'use client'

import { Button } from '@shared/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@shared/ui/table'
import { cn } from '@shared/ui/utils'
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from 'lucide-react'
import { type ReactNode, useState } from 'react'

import EmployeeEditDialog from '@/features/admin/employee-edit-dialog'
import type { Employee } from '@/libs/employees.server'

type EmployeeListProps = {
	employees: Employee[]
	emptyMessage?: string
	/** 휴직/퇴직 탭에서 사유 컬럼 표시 */
	showStatusReason?: boolean
	/** 관리자 편집 버튼. 사원 페이지에서는 false */
	showEdit?: boolean
}

type SortKey = 'name' | 'star'
type SortDirection = 'asc' | 'desc'

type SortState = {
	key: SortKey
	direction: SortDirection
}

/** ★ 티어: star 개수만큼 ⭐ 로 표시 (0~5) */
function StarTier({ star }: { star: number }) {
	if (star <= 0) {
		return <span className="text-muted-foreground">—</span>
	}

	return (
		<span aria-label={`${star}티어`} className="tracking-tight">
			{'⭐'.repeat(star)}
		</span>
	)
}

function compareName(a: Employee, b: Employee) {
	return a.name.localeCompare(b.name, 'ko')
}

/** 이름·★ 티어 정렬. 티어 동일 시 항상 이름 오름차순 */
function sortEmployees(employees: Employee[], sort: SortState | null) {
	if (!sort) return employees

	const { direction, key } = sort
	const directionFactor = direction === 'asc' ? 1 : -1

	return [...employees].sort((a, b) => {
		if (key === 'name') {
			return compareName(a, b) * directionFactor
		}

		const starDiff = (a.star - b.star) * directionFactor
		if (starDiff !== 0) return starDiff
		return compareName(a, b)
	})
}

type SortableHeadProps = {
	label: ReactNode
	sortKey: SortKey
	sort: SortState | null
	onSort: (key: SortKey) => void
}

function SortableHead({ label, sortKey, sort, onSort }: SortableHeadProps) {
	const isActive = sort?.key === sortKey
	const direction = isActive ? sort.direction : null
	const ariaSort = direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none'

	return (
		<TableHead aria-sort={ariaSort}>
			<Button
				type="button"
				variant="ghost"
				size="sm"
				className="-ml-2 h-8 gap-1 px-2 font-medium"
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
		</TableHead>
	)
}

function EmployeeList({
	employees,
	emptyMessage = '등록된 사원이 없습니다.',
	showStatusReason = false,
	showEdit = true
}: EmployeeListProps) {
	const [sort, setSort] = useState<SortState | null>(null)
	const columnCount = showStatusReason ? 5 : 4
	const sortedEmployees = sortEmployees(employees, sort)

	function handleSort(key: SortKey) {
		setSort((prev) => {
			if (prev?.key !== key) return { key, direction: 'asc' }
			if (prev.direction === 'asc') return { key, direction: 'desc' }
			return null
		})
	}

	return (
		// absolute inset으로 남은 높이를 확정 → overflow가 테이블 안에서만 동작
		<div className="relative min-h-0 w-full flex-1">
			<Table containerClassName="absolute inset-0 overflow-auto rounded-md border border-border">
				<TableHeader sticky className="[&_tr]:border-border/40 [&>tr>th]:bg-background">
					<TableRow className="border-border/40 hover:bg-transparent">
						<TableHead className="w-16">번호</TableHead>
						<SortableHead label="이름" sortKey="name" sort={sort} onSort={handleSort} />
						<SortableHead label="★ 티어" sortKey="star" sort={sort} onSort={handleSort} />
						{showStatusReason ? <TableHead>휴직/퇴직 사유</TableHead> : null}
						<TableHead>비고</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{sortedEmployees.length === 0 ? (
						<TableRow className="border-border/40">
							<TableCell colSpan={columnCount} className="text-muted-foreground h-48 text-center">
								{emptyMessage}
							</TableCell>
						</TableRow>
					) : (
						sortedEmployees.map((employee, index) => {
							const { id, name, note, star, statusReason } = employee
							return (
								<TableRow key={id} className="border-border/40">
									<TableCell className="tabular-nums">{index + 1}</TableCell>
									<TableCell>
										{showEdit ? (
											<div className="flex items-center gap-2">
												<span className="font-medium">{name}</span>
												<EmployeeEditDialog employee={employee} />
											</div>
										) : (
											<span className="font-medium">{name}</span>
										)}
									</TableCell>
									<TableCell>
										<StarTier star={star} />
									</TableCell>
									{showStatusReason ? (
										<TableCell className={cn(!statusReason && 'text-muted-foreground')}>
											{statusReason || '—'}
										</TableCell>
									) : null}
									<TableCell className={cn(!note && 'text-muted-foreground')}>{note || '—'}</TableCell>
								</TableRow>
							)
						})
					)}
				</TableBody>
			</Table>
		</div>
	)
}

export default EmployeeList
export type { EmployeeListProps }
