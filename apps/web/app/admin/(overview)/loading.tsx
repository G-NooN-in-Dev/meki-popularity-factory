import ContentLoading from '@/components/content-loading'
import ContentPending from '@/components/content-pending'

const TITLE = '오늘의 모집공고'
const DESCRIPTION = '오늘의 모집공고 현황입니다.'

function AdminOverviewLoading() {
	return (
		<ContentLoading title={TITLE} description={DESCRIPTION}>
			<ContentPending />
		</ContentLoading>
	)
}

export default AdminOverviewLoading
export { DESCRIPTION, TITLE }
