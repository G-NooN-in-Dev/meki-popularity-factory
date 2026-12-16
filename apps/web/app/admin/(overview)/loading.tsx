import ContentLoading from '@/components/content-loading'
import ContentPending from '@/components/content-pending'

const TITLE = '대시보드'
const DESCRIPTION = '추가 예정입니다.'

function AdminOverviewLoading() {
	return (
		<ContentLoading title={TITLE} description={DESCRIPTION}>
			<ContentPending />
		</ContentLoading>
	)
}

export default AdminOverviewLoading
export { DESCRIPTION, TITLE }
