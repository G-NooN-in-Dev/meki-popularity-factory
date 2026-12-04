import { createHash, timingSafeEqual } from 'node:crypto'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

/** 관리자 공유 비밀번호 (서버 전용) */
const ADMIN_PASSWORD = 'ablume-ent'

const ADMIN_SESSION_COOKIE = 'admin_session'
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7 // 7일

function getExpectedSessionToken() {
	return createHash('sha256').update(`admin:${ADMIN_PASSWORD}`).digest('hex')
}

function passwordsMatch(input: string, expected: string) {
	const inputBuffer = Buffer.from(input)
	const expectedBuffer = Buffer.from(expected)

	if (inputBuffer.length !== expectedBuffer.length) {
		return false
	}

	return timingSafeEqual(inputBuffer, expectedBuffer)
}

function isValidAdminPassword(password: string) {
	return passwordsMatch(password, ADMIN_PASSWORD)
}

async function isAdminAuthenticated() {
	const cookieStore = await cookies()
	const session = cookieStore.get(ADMIN_SESSION_COOKIE)?.value

	if (!session) {
		return false
	}

	return passwordsMatch(session, getExpectedSessionToken())
}

async function createAdminSession() {
	const cookieStore = await cookies()

	cookieStore.set(ADMIN_SESSION_COOKIE, getExpectedSessionToken(), {
		httpOnly: true,
		sameSite: 'lax',
		path: '/admin',
		maxAge: SESSION_MAX_AGE_SECONDS
	})
}

/** 미인증이면 로그인 화면(`/admin`)으로 보낸다. */
async function requireAdminAuth() {
	const authenticated = await isAdminAuthenticated()

	if (!authenticated) {
		redirect('/admin')
	}
}

export { ADMIN_SESSION_COOKIE, createAdminSession, isAdminAuthenticated, isValidAdminPassword, requireAdminAuth }
