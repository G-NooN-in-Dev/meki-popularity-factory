import { Spinner } from '@shared/ui/spinner'

/** 스켈레톤 위의 대기 표시. 스피너가 상태를 알리고, 글자는 화면용으로만 둔다. */
function LoadingStatus() {
	return (
		<p className="text-muted-foreground flex items-center gap-2 text-sm">
			<Spinner aria-label="불러오는 중" className="text-foreground" />
			<span aria-hidden>불러오는 중</span>
		</p>
	)
}

export default LoadingStatus
