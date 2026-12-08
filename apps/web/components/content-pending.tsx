import LoadingStatus from '@/components/loading-status'

/**
 * 데이터가 있는지 모르는 동안의 대기 표시.
 * 공고처럼 비어 있을 수 있는 화면은 스켈레톤 대신 스피너만 둔다.
 */
function ContentPending() {
	return (
		<div aria-busy="true" aria-live="polite">
			<LoadingStatus />
		</div>
	)
}

export default ContentPending
