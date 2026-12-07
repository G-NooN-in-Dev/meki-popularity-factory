import type { Metadata } from 'next'

import RecruitmentCreateForm from '@/features/admin/recruitment-create-form'
import RecruitmentTodayAdminPanel from '@/features/admin/recruitment-today-admin-panel'
import LiveRefresh from '@/features/recruitment/live-refresh'
import { requireAdminAuth } from '@/libs/admin-auth.server'
import { loadAdminRecruitmentPage } from '@/libs/admin-recruitment.loader'
import { PAGE_META } from '@/libs/page-meta-constants'

export const metadata: Metadata = {
	...PAGE_META.adminRecruitment,
	robots: {
		index: false,
		follow: false
	}
}

async function AdminRecruitmentPage() {
	await requireAdminAuth()
	const { activeEmployees, today } = await loadAdminRecruitmentPage()

	return (
		<main className="flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto">
			<LiveRefresh />
			<div className="flex flex-col gap-2">
				<h1 className="text-2xl font-semibold tracking-tight">모집공고 관리</h1>
				<p className="text-muted-foreground text-sm">
					모집공고를 생성·수정·삭제합니다. 생성된 공고는 자정이 지나면 자동으로 삭제됩니다.
				</p>
			</div>

			<section className="flex flex-col gap-4">
				<h2 className="text-lg font-semibold tracking-tight">{today ? '공고 수정' : '공고 생성'}</h2>
				{/* 공고가 생기거나 사라지면 key가 바뀌어 폼이 해당 모드의 초기값으로 다시 마운트된다 */}
				<RecruitmentCreateForm
					key={today ? `edit-${today.recruitment.id}` : 'create'}
					activeEmployees={activeEmployees}
					today={today}
				/>
			</section>

			{today ? (
				<section className="flex flex-col gap-4 border-t pt-8">
					<h2 className="text-lg font-semibold tracking-tight">오늘의 공고</h2>
					<RecruitmentTodayAdminPanel detail={today} />
				</section>
			) : null}
		</main>
	)
}

export default AdminRecruitmentPage
