type ApplyStatusMessageInput = {
	isOpen: boolean
	isFull: boolean
	opensLabel: string
	openSlots: number
	waitlistedCount: number
}

type ApplyCtaLabelInput = {
	isOpen: boolean
	isFull: boolean
	opensLabel: string
}

/** 신청 가능 여부·잔여/예비 안내 문구 (CTA · Drawer · 사이드 공통) */
function getApplyStatusMessage({
	isOpen,
	isFull,
	opensLabel,
	openSlots,
	waitlistedCount
}: ApplyStatusMessageInput): string {
	if (!isOpen) {
		return `아직 오픈되지 않았습니다. (오픈 시간 : ${opensLabel})`
	}

	if (isFull) {
		return `정원이 마감되었습니다.\n신청 시 예비번호가 부여됩니다. (예비 ${waitlistedCount}명)`
	}

	return `지금 바로 신청하세요!! (남은 자리 ${openSlots}명)`
}

/** 신청 제출 버튼 라벨 (오픈 전에는 비활성 + 대기 문구) */
function getApplyCtaLabel({ isOpen, isFull, opensLabel }: ApplyCtaLabelInput): string {
	if (!isOpen) {
		return `오픈 대기 (${opensLabel})`
	}

	if (isFull) {
		return '예비 신청하기'
	}

	return '신청하기'
}

/** 모바일 상단 CTA — Drawer 진입용. 오픈 전에는 사전 설정 유도 */
function getApplyEntryCtaLabel({ isOpen, isFull, opensLabel }: ApplyCtaLabelInput): string {
	if (!isOpen) {
		return '사전 설정하기'
	}

	return getApplyCtaLabel({ isOpen, isFull, opensLabel })
}

/** 안내 문구 강조 (정원 마감 시 destructive) */
function getApplyStatusClassName(isOpen: boolean, isFull: boolean): string {
	return isFull && isOpen
		? 'text-destructive text-sm font-semibold whitespace-pre-line'
		: 'text-muted-foreground text-sm'
}

export { getApplyCtaLabel, getApplyEntryCtaLabel, getApplyStatusClassName, getApplyStatusMessage }
export type { ApplyCtaLabelInput, ApplyStatusMessageInput }
