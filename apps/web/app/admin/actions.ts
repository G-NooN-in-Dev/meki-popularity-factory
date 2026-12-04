'use server'

import { createAdminSession, isValidAdminPassword } from '@/libs/admin-auth.server'

type AdminLoginState = {
	error: string | null
}

async function loginAdmin(_prevState: AdminLoginState, formData: FormData): Promise<AdminLoginState> {
	const password = formData.get('password')

	if (typeof password !== 'string' || password.length === 0) {
		return { error: '비밀번호를 입력해 주세요.' }
	}

	if (!isValidAdminPassword(password)) {
		return { error: '비밀번호가 올바르지 않습니다.' }
	}

	await createAdminSession()

	return { error: null }
}

export { loginAdmin }
export type { AdminLoginState }
