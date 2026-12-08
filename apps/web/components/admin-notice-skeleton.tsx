import { Skeleton } from '@shared/ui/skeleton'

import LoadingStatus from '@/components/loading-status'

/** 공지 관리 — 본문 입력칸과 저장 버튼 */
function AdminNoticeSkeleton() {
	return (
		<div aria-busy="true" aria-live="polite" className="flex max-w-2xl flex-col gap-6">
			<LoadingStatus />
			<div className="flex flex-col gap-2">
				<div className="border-input flex min-h-64 flex-col gap-3 rounded-md border p-3">
					<Skeleton className="h-4 w-11/12" />
					<Skeleton className="h-4 w-4/5" />
					<Skeleton className="h-4 w-2/3" />
					<Skeleton className="mt-2 h-4 w-3/4" />
				</div>
				<Skeleton className="ml-auto h-3 w-20" />
			</div>
			<Skeleton className="h-9 w-16" />
		</div>
	)
}

export default AdminNoticeSkeleton
