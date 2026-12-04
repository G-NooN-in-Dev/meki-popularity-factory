import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'

import * as schema from '@/libs/db/schema'

/** Neon + Drizzle 클라이언트. 서버 전용 — 클라 번들에 넣지 말 것. */
function getDb() {
	const databaseUrl = process.env.DATABASE_URL

	if (!databaseUrl) {
		throw new Error('DATABASE_URL이 없습니다. apps/web/.env.local을 확인하세요.')
	}

	const sql = neon(databaseUrl)
	return drizzle({ client: sql, schema })
}

export { getDb }
