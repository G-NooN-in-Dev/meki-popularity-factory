'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

const DEFAULT_REFRESH_MS = 5000

type LiveRefreshProps = {
	intervalMs?: number
}

/**
 * 모집 현황을 보여주는 화면(관리자·사원)에서 서버 데이터를 주기적으로 다시 받는다.
 * - 탭이 숨겨져 있으면 요청을 건너뛰어 불필요한 서버 호출을 줄인다.
 * - 탭이 다시 보이면 주기를 기다리지 않고 즉시 갱신한다.
 */
function LiveRefresh({ intervalMs = DEFAULT_REFRESH_MS }: LiveRefreshProps) {
	const router = useRouter()

	useEffect(() => {
		const refresh = window.setInterval(() => {
			if (document.visibilityState === 'visible') {
				router.refresh()
			}
		}, intervalMs)

		function handleVisibilityChange() {
			if (document.visibilityState === 'visible') {
				router.refresh()
			}
		}

		document.addEventListener('visibilitychange', handleVisibilityChange)

		return () => {
			window.clearInterval(refresh)
			document.removeEventListener('visibilitychange', handleVisibilityChange)
		}
	}, [intervalMs, router])

	return null
}

export default LiveRefresh
export type { LiveRefreshProps }
