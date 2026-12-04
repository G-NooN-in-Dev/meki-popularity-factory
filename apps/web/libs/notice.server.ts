import { asc, eq } from 'drizzle-orm'

import { getDb } from '@/libs/db.server'
import { siteNotice } from '@/libs/db/schema'

type SiteNotice = typeof siteNotice.$inferSelect

type SaveNoticeInput = {
	body: string
}

/** 공지 1건 조회. 없으면 null */
async function getNotice(): Promise<SiteNotice | null> {
	const db = getDb()
	const [notice] = await db.select().from(siteNotice).orderBy(asc(siteNotice.id)).limit(1)
	return notice ?? null
}

/** 공지 저장(없으면 생성, 있으면 갱신). 항상 1행만 유지 */
async function saveNotice(input: SaveNoticeInput): Promise<SiteNotice> {
	const db = getDb()
	const existing = await getNotice()

	if (existing) {
		const [notice] = await db
			.update(siteNotice)
			.set({
				body: input.body,
				updatedAt: new Date()
			})
			.where(eq(siteNotice.id, existing.id))
			.returning()

		if (!notice) {
			throw new Error('공지 수정 결과를 받지 못했습니다.')
		}

		return notice
	}

	const [notice] = await db
		.insert(siteNotice)
		.values({
			body: input.body
		})
		.returning()

	if (!notice) {
		throw new Error('공지 등록 결과를 받지 못했습니다.')
	}

	return notice
}

export { getNotice, saveNotice }
export type { SaveNoticeInput, SiteNotice }
