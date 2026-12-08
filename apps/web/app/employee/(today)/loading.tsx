import ContentLoading from '@/components/content-loading'
import ContentPending from '@/components/content-pending'

const TITLE = '오늘의 모집공고'
const DESCRIPTION = '신청할 사원을 선택하고 비밀번호를 설정하세요. 모집공고가 오픈되면 실시간으로 자리가 배치됩니다.'

function EmployeeTodayLoading() {
	return (
		<ContentLoading title={TITLE} description={DESCRIPTION}>
			<ContentPending />
		</ContentLoading>
	)
}

export default EmployeeTodayLoading
export { DESCRIPTION, TITLE }
