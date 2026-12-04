import { getNotice, type SiteNotice } from '@/libs/notice.server'

type HomePageData = {
	notice: SiteNotice | null
}

/** 메인 페이지용 데이터 */
async function loadHomePage(): Promise<HomePageData> {
	const notice = await getNotice()
	return { notice }
}

export { loadHomePage }
export type { HomePageData }
