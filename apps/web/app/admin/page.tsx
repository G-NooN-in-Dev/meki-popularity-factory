import type { Metadata } from 'next'

import PageShell from '@/components/page-shell'
import { AdminLoginForm } from '@/features/admin/admin-login-form'
import LiveRefresh from '@/features/recruitment/live-refresh'
import RecruitmentStatusPanel from '@/features/recruitment/recruitment-status-panel'
import { isAdminAuthenticated } from '@/libs/admin-auth.server'
import { loadAdminDashboardPage } from '@/libs/admin-dashboard.loader'
import { PAGE_META } from '@/libs/page-meta-constants'

export const metadata: Metadata = {
	...PAGE_META.admin,
	robots: {
		index: false,
		follow: false
	}
}

async function AdminPage() {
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

	const { today } = await loadAdminDashboardPage()

	return (
		<main className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto">
			<LiveRefresh />
			<div className="flex flex-col gap-2">
				<h1 className="text-2xl font-semibold tracking-tight">오늘의 모집공고</h1>
				<p className="text-muted-foreground text-sm">오늘의 모집공고 현황입니다.</p>
			</div>

			{today ? (
				<RecruitmentStatusPanel detail={today} />
			) : (
				<p className="text-muted-foreground text-sm">오늘 생성한 모집공고가 없습니다.</p>
			)}
		</main>
	)
}

export default AdminPage
