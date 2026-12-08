import { Skeleton } from '@shared/ui/skeleton'
import { cn } from '@shared/ui/utils'

import LoadingStatus from '@/components/loading-status'

const ROW_NAME_WIDTHS = ['w-16', 'w-24', 'w-20', 'w-28', 'w-14', 'w-32', 'w-20', 'w-24'] as const

/** 사원 관리 — 상태 탭과 목록 표 */
function AdminEmployeesSkeleton() {
	return (
		<div aria-busy="true" aria-live="polite" className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden">
			<LoadingStatus />
			<div className="flex shrink-0 gap-2">
				<Skeleton className="h-8 w-20" />
				<Skeleton className="h-8 w-20" />
				<Skeleton className="h-8 w-20" />
			</div>
			<div className="border-border flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border">
				<div className="border-border/40 grid shrink-0 grid-cols-[4rem_1.4fr_0.8fr_1.6fr] gap-3 border-b p-3">
					<Skeleton className="h-3 w-8" />
					<Skeleton className="h-3 w-10" />
					<Skeleton className="h-3 w-12" />
					<Skeleton className="h-3 w-8" />
				</div>
				<ul className="flex min-h-0 flex-1 flex-col overflow-hidden">
					{ROW_NAME_WIDTHS.map((nameWidth, index) => (
						<li
							key={`${nameWidth}-${index}`}
							className="border-border/40 grid grid-cols-[4rem_1.4fr_0.8fr_1.6fr] items-center gap-3 border-b p-3 last:border-b-0"
						>
							<Skeleton className="h-3 w-4" />
							<span className="flex items-center gap-2">
								<Skeleton className={cn('h-4', nameWidth)} />
								<Skeleton className="h-6 w-12" />
							</span>
							<Skeleton className="h-3 w-10" />
							<Skeleton className="h-3 w-24 max-w-full" />
						</li>
					))}
				</ul>
			</div>
		</div>
	)
}

export default AdminEmployeesSkeleton
