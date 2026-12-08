import type { Metadata } from 'next'
import { Suspense } from 'react'

import { DESCRIPTION, TITLE } from '@/app/admin/recruitment/loading'
import ContentPending from '@/components/content-pending'
import PageHeading from '@/components/page-heading'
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

	return (
		<main className="flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto">
			<PageHeading title={TITLE} description={DESCRIPTION} />
			<Suspense fallback={<ContentPending />}>
				<AdminRecruitmentContent />
			</Suspense>
		</main>
	)
}

async function AdminRecruitmentContent() {
	const { activeEmployees, today } = await loadAdminRecruitmentPage()

	return (
		<>
			<LiveRefresh />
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
		</>
	)
}

export default AdminRecruitmentPage
