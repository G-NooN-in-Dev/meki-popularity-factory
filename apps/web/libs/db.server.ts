import { neon, type NeonQueryFunction } from '@neondatabase/serverless'

/** Neon SQL 클라이언트 (요청당 HTTP). 서버 전용 — 클라 번들에 넣지 말 것. */
function getSql(): NeonQueryFunction<false, false> {
	const databaseUrl = process.env.DATABASE_URL

	if (!databaseUrl) {
		throw new Error('DATABASE_URL이 없습니다. apps/web/.env.local을 확인하세요.')
	}

	return neon(databaseUrl)
}

export { getSql }
