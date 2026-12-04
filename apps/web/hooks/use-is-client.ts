import { useSyncExternalStore } from 'react'

const emptySubscribe = () => () => {}

/**
 * 클라이언트 마운트 여부.
 * `useEffect` + `setState` 대신 `useSyncExternalStore`로 hydration-safe 판별.
 */
function useIsClient() {
	return useSyncExternalStore(
		emptySubscribe,
		() => true,
		() => false
	)
}

export { useIsClient }
