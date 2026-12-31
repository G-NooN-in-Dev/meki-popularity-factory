import { Skeleton } from '@shared/ui/skeleton'
import { cn } from '@shared/ui/utils'

import LoadingStatus from '@/components/loading-status'

const ROW_NAME_WIDTHS = ['w-16', 'w-24', 'w-20', 'w-28', 'w-14', 'w-32', 'w-20', 'w-24'] as const

/** 대시보드 — 기간별 TOP3와 사원별 선정 횟수 표 */
function AdminDashboardSkeleton() {
	return (
		<div aria-busy="true" aria-live="polite" className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden">
			<LoadingStatus />
			<div className="grid shrink-0 gap-3 md:grid-cols-2">
				<div className="border-border flex flex-col gap-3 rounded-xl border p-4">
					<Skeleton className="h-4 w-28" />
					<Skeleton className="h-3 w-40" />
					<Skeleton className="h-4 w-full" />
					<Skeleton className="h-4 w-5/6" />
					<Skeleton className="h-4 w-4/6" />
				</div>
				<div className="border-border flex flex-col gap-3 rounded-xl border p-4">
					<Skeleton className="h-4 w-28" />
					<Skeleton className="h-3 w-40" />
					<Skeleton className="h-4 w-full" />
					<Skeleton className="h-4 w-5/6" />
					<Skeleton className="h-4 w-4/6" />
				</div>
			</div>
			<div className="border-border flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border">
				<div className="border-border/40 grid shrink-0 grid-cols-[4rem_1.4fr_0.8fr_0.7fr_0.7fr_0.7fr] gap-3 border-b p-3">
					<Skeleton className="h-3 w-8" />
					<Skeleton className="h-3 w-10" />
					<Skeleton className="h-3 w-8" />
					<Skeleton className="ml-auto h-3 w-10" />
					<Skeleton className="ml-auto h-3 w-8" />
					<Skeleton className="ml-auto h-3 w-8" />
				</div>
				<ul className="flex min-h-0 flex-1 flex-col overflow-hidden">
					{ROW_NAME_WIDTHS.map((nameWidth, index) => (
						<li
							key={`${nameWidth}-${index}`}
							className="border-border/40 grid grid-cols-[4rem_1.4fr_0.8fr_0.7fr_0.7fr_0.7fr] items-center gap-3 border-b p-3 last:border-b-0"
						>
							<Skeleton className="h-3 w-4" />
							<Skeleton className={cn('h-4', nameWidth)} />
							<Skeleton className="h-5 w-10" />
							<Skeleton className="ml-auto h-3 w-6" />
							<Skeleton className="ml-auto h-3 w-6" />
							<Skeleton className="ml-auto h-3 w-6" />
						</li>
					))}
				</ul>
			</div>
		</div>
	)
}

export default AdminDashboardSkeleton
