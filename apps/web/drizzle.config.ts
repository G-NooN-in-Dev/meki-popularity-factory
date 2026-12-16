import { config } from 'dotenv'
import { defineConfig } from 'drizzle-kit'

// Next.js는 .env.local을 쓰지만 drizzle-kit은 자동 로드하지 않음
config({ path: ['.env.local', '.env'], quiet: true })

// 마이그레이션은 direct(unpooled) 권장. Vercel/Neon은 보통 둘 다 주입함
const databaseUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL

if (!databaseUrl) {
	throw new Error('DATABASE_URL 또는 DATABASE_URL_UNPOOLED이 필요합니다.')
}

export default defineConfig({
	schema: './libs/db/schema.ts',
	out: './drizzle',
	dialect: 'postgresql',
	dbCredentials: {
		url: databaseUrl
	}
})
