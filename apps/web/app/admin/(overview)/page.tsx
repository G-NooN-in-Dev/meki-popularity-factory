import type { Metadata } from 'next'
import { Suspense } from 'react'

import AdminOverviewLoading, { DESCRIPTION, TITLE } from '@/app/admin/(overview)/loading'
import AdminDashboardSkeleton from '@/components/admin-dashboard-skeleton'
import PageHeading from '@/components/page-heading'
import PageShell from '@/components/page-shell'
import { AdminLoginForm } from '@/features/admin/admin-login-form'
import DashboardStatsTable from '@/features/admin/dashboard-stats-table'
import DashboardTopRanks from '@/features/admin/dashboard-top-ranks'
import { isAdminAuthenticated } from '@/libs/admin-auth.server'
import { loadAdminDashboardPage } from '@/libs/admin-dashboard.loader'
import { formatKstDate } from '@/libs/kst-date'
import { PAGE_META } from '@/libs/page-meta-constants'

export const metadata: Metadata = {
	...PAGE_META.admin,
	robots: {
		index: false,
		follow: false
	}
}

function AdminPage() {
	return (
		<Suspense fallback={<AdminOverviewLoading />}>
			<AdminPageContent />
		</Suspense>
	)
}

async function AdminPageContent() {
	const authenticated = await isAdminAuthenticated()

	if (!authenticated) {
		return (
			<PageShell>
				<div className="flex flex-1 flex-col items-center justify-center gap-6 py-16">
					<div className="flex flex-col gap-2">
						<p className="text-muted-foreground text-sm tracking-wide uppercase">관리자 페이지</p>
						<h1 className="text-3xl font-semibold tracking-tight">당신이 관리자요?</h1>
						<p className="text-muted-foreground text-sm/6">그럼 어디 한번 비밀번호를 입력해보시오.</p>
					</div>
					<AdminLoginForm />
				</div>
			</PageShell>
		)
	}

	return (
		<main className="flex min-h-0 flex-1 flex-col gap-6 overflow-hidden">
			<PageHeading title={TITLE} description={DESCRIPTION} action={`기준일 ${formatKstDate()}`} />
			<Suspense fallback={<AdminDashboardSkeleton />}>
				<AdminDashboardContent />
			</Suspense>
		</main>
	)
}

async function AdminDashboardContent() {
	const { weeklyTop, monthlyTop, weeklyRangeLabel, monthlyRangeLabel, stats } = await loadAdminDashboardPage()

	return (
		<div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden">
			<DashboardTopRanks
				weeklyTop={weeklyTop}
				monthlyTop={monthlyTop}
				weeklyRangeLabel={weeklyRangeLabel}
				monthlyRangeLabel={monthlyRangeLabel}
			/>
			<DashboardStatsTable stats={stats} />
		</div>
	)
}

export default AdminPage
