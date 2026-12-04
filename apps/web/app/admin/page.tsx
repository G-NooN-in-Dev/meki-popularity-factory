import type { Metadata } from 'next'

import { AdminLoginForm } from '@/features/admin/admin-login-form'
import { isAdminAuthenticated } from '@/libs/admin-auth.server'

export const metadata: Metadata = {
	title: '관리자',
	robots: {
		index: false,
		follow: false
	}
}

async function AdminPage() {
	const authenticated = await isAdminAuthenticated()

	if (!authenticated) {
		return (
			<main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start justify-center gap-6 px-6 py-24">
				<div className="flex flex-col gap-2">
					<p className="text-muted-foreground text-sm tracking-wide uppercase">Admin</p>
					<h1 className="text-3xl font-semibold tracking-tight">관리자 입장</h1>
					<p className="text-muted-foreground text-sm leading-6">비밀번호를 입력해 주세요.</p>
				</div>
				<AdminLoginForm />
			</main>
		)
	}

	return (
		<main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start justify-center gap-4 px-6 py-24">
			<p className="text-muted-foreground text-sm tracking-wide uppercase">Admin</p>
			<h1 className="text-3xl font-semibold tracking-tight">관리자</h1>
			<p className="text-muted-foreground text-sm leading-6">인증되었습니다.</p>
		</main>
	)
}

export default AdminPage
