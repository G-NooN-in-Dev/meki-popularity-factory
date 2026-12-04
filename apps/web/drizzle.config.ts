import { config } from 'dotenv'
import { defineConfig } from 'drizzle-kit'

// Next.js는 .env.local을 쓰지만 drizzle-kit은 자동 로드하지 않음
config({ path: ['.env.local', '.env'], quiet: true })

export default defineConfig({
	schema: './libs/db/schema.ts',
	out: './drizzle',
	dialect: 'postgresql',
	dbCredentials: {
		url: process.env.DATABASE_URL!
	}
})
