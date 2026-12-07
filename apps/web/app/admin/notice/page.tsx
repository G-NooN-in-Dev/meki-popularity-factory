import type { Metadata } from 'next'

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
	const { notice } = await loadAdminNoticePage()

	return (
		<main className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto">
			<div className="flex flex-col gap-2">
				<h1 className="text-2xl font-semibold tracking-tight">공지 관리</h1>
				<p className="text-muted-foreground text-sm">작성된 공지는 메인 페이지에 표시됩니다.</p>
			</div>
			<NoticeEditForm initialBody={notice?.body ?? ''} />
		</main>
	)
}

export default AdminNoticePage
