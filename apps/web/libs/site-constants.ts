const SITE_NAME = '어블룸 엔터테인먼트'

const SITE_DESCRIPTION = '귤.. 좋아하세요?'

const SITE_IMAGE = '/ablume.png'

// OG 등 절대 URL이 필요한 메타데이터의 기준 주소. 커스텀 도메인 > Vercel 프로덕션 도메인 > 로컬 순.
const SITE_URL =
	process.env.NEXT_PUBLIC_SITE_URL ??
	(process.env.VERCEL_PROJECT_PRODUCTION_URL
		? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
		: 'http://localhost:3000')

export { SITE_DESCRIPTION, SITE_IMAGE, SITE_NAME, SITE_URL }
