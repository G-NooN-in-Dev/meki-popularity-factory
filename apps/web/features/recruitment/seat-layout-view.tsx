import { cn } from '@shared/ui/utils'

import type { SeatLayout, SeatSlot } from '@/libs/recruitment-seats'

type SeatLayoutViewProps = {
	layout: SeatLayout
	className?: string
	/** 주어지면 배정된 좌석을 클릭해 선택할 수 있다 (관리자 취소용) */
	onSelectEmployee?: (employeeId: number) => void
	selectedEmployeeId?: number | null
	selectDisabled?: boolean
}

type SeatCellProps = {
	label: string
	occupant: SeatSlot['occupant']
	onSelectEmployee?: (employeeId: number) => void
	selected?: boolean
	selectDisabled?: boolean
}

function SeatCell({ label, occupant, onSelectEmployee, selected = false, selectDisabled = false }: SeatCellProps) {
	const baseClassName = cn(
		'flex min-h-14 min-w-28 flex-col items-center justify-center gap-0.5 rounded-md border px-3 py-2 text-center',
		occupant ? 'border-solid' : 'border-dashed opacity-60'
	)

	const content = (
		<>
			<span className="text-muted-foreground text-xs">{label}</span>
			{occupant ? (
				<>
					<span className="text-sm font-medium">{occupant.name}</span>
					<span className="text-muted-foreground text-[11px]">{occupant.role === 'fixed' ? '우대' : '신청'}</span>
				</>
			) : (
				<span className="text-muted-foreground text-sm">빈자리</span>
			)}
		</>
	)

	// 선택 가능한 좌석은 영역 전체가 클릭되므로 네이티브 button 사용
	if (occupant && onSelectEmployee) {
		return (
			<button
				type="button"
				disabled={selectDisabled}
				aria-pressed={selected}
				onClick={() => onSelectEmployee(occupant.employeeId)}
				className={cn(
					baseClassName,
					'focus-visible:ring-ring/50 hover:bg-muted cursor-pointer outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50',
					selected && 'border-primary bg-muted ring-primary ring-2'
				)}
			>
				{content}
			</button>
		)
	}

	return <div className={baseClassName}>{content}</div>
}

/** ∩ 형태 자리 배치 (가운데 상단 어블룸). 디자인 전 기본 뷰 */
function SeatLayoutView({
	layout,
	className,
	onSelectEmployee,
	selectedEmployeeId = null,
	selectDisabled = false
}: SeatLayoutViewProps) {
	return (
		<div className={cn('flex flex-col items-center gap-3', className)}>
			<div className="bg-muted flex min-h-14 min-w-28 items-center justify-center rounded-md border px-4 py-2">
				<span className="text-sm font-semibold tracking-wide">{layout.centerLabel}</span>
			</div>

			<div className="flex flex-col gap-2">
				{layout.rows.map((row) => (
					<div key={row.row} className="flex items-center justify-center gap-10 md:gap-16">
						<SeatCell
							label={`좌${row.row}`}
							occupant={row.left.occupant}
							onSelectEmployee={onSelectEmployee}
							selected={row.left.occupant?.employeeId === selectedEmployeeId}
							selectDisabled={selectDisabled}
						/>
						{row.right ? (
							<SeatCell
								label={`우${row.row}`}
								occupant={row.right.occupant}
								onSelectEmployee={onSelectEmployee}
								selected={row.right.occupant?.employeeId === selectedEmployeeId}
								selectDisabled={selectDisabled}
							/>
						) : (
							<div className="min-w-28" aria-hidden />
						)}
					</div>
				))}
			</div>
		</div>
	)
}

export default SeatLayoutView
