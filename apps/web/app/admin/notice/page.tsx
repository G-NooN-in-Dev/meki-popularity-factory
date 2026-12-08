import type { Metadata } from 'next'
import { Suspense } from 'react'

import { DESCRIPTION, TITLE } from '@/app/admin/notice/loading'
import AdminNoticeSkeleton from '@/components/admin-notice-skeleton'
import PageHeading from '@/components/page-heading'
import NoticeEditForm from '@/features/admin/notice-edit-form'
import { requireAdminAuth } from '@/libs/admin-auth.server'
import { loadAdminNoticePage } from '@/libs/admin-notice.loader'
import { PAGE_META } from '@/libs/page-meta-constants'

export const metadata: Metadata = {
	...PAGE_META.adminNotice,
	robots: {
		index: false,
		follow: false
	}
}

async function AdminNoticePage() {
	await requireAdminAuth()

	return (
		<main className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto">
			<PageHeading title={TITLE} description={DESCRIPTION} />
			<Suspense fallback={<AdminNoticeSkeleton />}>
				<AdminNoticeContent />
			</Suspense>
		</main>
	)
}

async function AdminNoticeContent() {
	const { notice } = await loadAdminNoticePage()

	return <NoticeEditForm initialBody={notice?.body ?? ''} />
}

export default AdminNoticePage
