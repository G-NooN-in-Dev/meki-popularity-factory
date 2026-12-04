import { getNotice, type SiteNotice } from '@/libs/notice.server'

type AdminNoticePageData = {
	notice: SiteNotice | null
}

/** 관리자 공지 편집용 데이터 */
async function loadAdminNoticePage(): Promise<AdminNoticePageData> {
	const notice = await getNotice()
	return { notice }
}

export { loadAdminNoticePage }
export type { AdminNoticePageData }
