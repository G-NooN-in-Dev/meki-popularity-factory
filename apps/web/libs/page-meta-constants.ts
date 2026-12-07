import { SITE_DESCRIPTION, SITE_NAME } from '@/libs/site-constants'

type PageMeta = {
	title: string
	description: string
}

/** 페이지별 title·description. 각 page의 `metadata`(OG title·description 포함)가 여기 값을 쓴다. */
const PAGE_META = {
	home: { title: SITE_NAME, description: SITE_DESCRIPTION },
	admin: { title: '관리자', description: '모집공고 현황을 확인하고 사원·공지·모집공고를 관리합니다.' },
	adminEmployees: { title: '사원 관리', description: '사원을 등록하고 재직 상태와 정보를 수정합니다.' },
	adminNotice: { title: '공지 관리', description: '메인 페이지에 표시될 공지를 작성합니다.' },
	adminRecruitment: {
		title: '모집공고 관리',
		description: '모집공고를 생성·수정·삭제하고 오늘의 신청 현황을 확인합니다.'
	},
	employee: { title: '오늘의 모집공고', description: '오늘의 모집공고에 신청하고 실시간 자리 배치를 확인하세요.' },
	employeeList: { title: '사원 목록', description: '재직 중인 사원 목록을 확인합니다.' }
} satisfies Record<string, PageMeta>

export { PAGE_META }
