import type { Metadata } from 'next'
import { Suspense } from 'react'

import { DESCRIPTION, TITLE } from '@/app/admin/recruitment/loading'
import ContentPending from '@/components/content-pending'
import PageHeading from '@/components/page-heading'
import RecruitmentManagePanel from '@/features/admin/recruitment-manage-panel'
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
			<RecruitmentManagePanel
				key={today ? `edit-${today.recruitment.id}` : 'create'}
				activeEmployees={activeEmployees}
				today={today}
			/>
		</>
	)
}

export default AdminRecruitmentPage
