/**
 * 공지 본문 정규화.
 * - `\r\n`/`\r` → `\n` (textarea·OS 개행 차이 해소)
 * - 앞뒤 개행 제거 (저장 action과 동일)
 */
function normalizeNoticeBody(value: string) {
	return value.replace(/\r\n?/g, '\n').replace(/^\n+|\n+$/g, '')
}

export { normalizeNoticeBody }
