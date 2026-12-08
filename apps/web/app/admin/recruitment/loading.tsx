import ContentLoading from '@/components/content-loading'
import ContentPending from '@/components/content-pending'

const TITLE = '모집공고 관리'
const DESCRIPTION = '모집공고를 생성·수정·삭제합니다. 생성된 공고는 자정이 지나면 자동으로 삭제됩니다.'

function AdminRecruitmentLoading() {
	return (
		<ContentLoading title={TITLE} description={DESCRIPTION} className="gap-8">
			<ContentPending />
		</ContentLoading>
	)
}

export default AdminRecruitmentLoading
export { DESCRIPTION, TITLE }
