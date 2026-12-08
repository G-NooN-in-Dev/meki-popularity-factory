import AdminNoticeSkeleton from '@/components/admin-notice-skeleton'
import ContentLoading from '@/components/content-loading'

const TITLE = '공지 관리'
const DESCRIPTION = '작성된 공지는 메인 페이지에 표시됩니다.'

function AdminNoticeLoading() {
	return (
		<ContentLoading title={TITLE} description={DESCRIPTION}>
			<AdminNoticeSkeleton />
		</ContentLoading>
	)
}

export default AdminNoticeLoading
export { DESCRIPTION, TITLE }
