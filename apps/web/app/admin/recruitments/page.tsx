import type { Metadata } from 'next'

import { requireAdminAuth } from '@/libs/admin-auth.server'

export const metadata: Metadata = {
	title: '모집공고 관리',
	robots: {
		index: false,
		follow: false
	}
}

async function AdminRecruitmentsPage() {
	await requireAdminAuth()

	return (
		<main className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
			<h1 className="text-2xl font-semibold tracking-tight">모집공고 관리</h1>
		</main>
	)
}

export default AdminRecruitmentsPage
