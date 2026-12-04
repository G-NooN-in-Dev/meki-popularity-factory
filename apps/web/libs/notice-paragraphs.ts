/** 공지 본문을 빈 줄 기준 문단 배열로 나눈다. 빈 문단은 제거 */
function splitNoticeParagraphs(body: string): string[] {
	return body
		.split(/\n\s*\n/)
		.map((paragraph) => paragraph.trim())
		.filter((paragraph) => paragraph.length > 0)
}

export { splitNoticeParagraphs }
