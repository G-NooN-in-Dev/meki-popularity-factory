/** Asia/Seoul 오프셋 (ms). DST 없음 */
const KST_OFFSET_MS = 9 * 60 * 60 * 1000

type KstDayRange = {
	/** 시작 KST 날짜 00:00:00.000+09:00 */
	start: Date
	/** 종료 KST 날짜 00:00:00.000+09:00 (exclusive) */
	end: Date
}

/** `getUTC*()`로 읽으면 KST 값이 나오는 Date. 실제 시각이 아니므로 파일 내부에서만 사용 */
const toKstClock = (date: Date) => new Date(date.getTime() + KST_OFFSET_MS)

/** KST 연·월·일 00:00 → 실제 Date. month/day가 범위를 넘으면 자동으로 이월 */
const fromKst = (year: number, month: number, day: number) => new Date(Date.UTC(year, month - 1, day) - KST_OFFSET_MS)

/** UTC Date → KST 연·월·일 */
function getKstYmd(date: Date) {
	const kst = toKstClock(date)

	return {
		year: kst.getUTCFullYear(),
		month: kst.getUTCMonth() + 1,
		day: kst.getUTCDate()
	}
}

/** KST 달력 하루의 [start, end) UTC Date 범위 */
function getKstDayRange(date: Date): KstDayRange {
	const { year, month, day } = getKstYmd(date)
	return { start: fromKst(year, month, day), end: fromKst(year, month, day + 1) }
}

/** KST 기준 이번 주(월 00:00 ~ 다음 월 00:00) */
function getKstWeekRange(date: Date): KstDayRange {
	const { year, month, day } = getKstYmd(date)
	// 일(0)~토(6) → 월요일부터 지난 일수
	const daysFromMonday = (toKstClock(date).getUTCDay() + 6) % 7
	const monday = day - daysFromMonday

	return { start: fromKst(year, month, monday), end: fromKst(year, month, monday + 7) }
}

/** KST 기준 이번 달(1일 00:00 ~ 다음 달 1일 00:00) */
function getKstMonthRange(date: Date): KstDayRange {
	const { year, month } = getKstYmd(date)
	return { start: fromKst(year, month, 1), end: fromKst(year, month + 1, 1) }
}

/**
 * `<input type="datetime-local">` 값(`YYYY-MM-DDTHH:mm`)을 KST로 해석해 Date로 변환.
 * 잘못된 형식이거나 존재하지 않는 날짜면 null.
 */
function parseKstDateTimeLocal(value: string): Date | null {
	const input = value.trim()

	if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(input)) {
		return null
	}

	const date = new Date(`${input}:00+09:00`)

	if (Number.isNaN(date.getTime())) {
		return null
	}

	// 2월 31일처럼 다음 달로 이월된 날짜는 원래 입력과 달라지므로 걸러진다
	return toKstDateTimeLocalValue(date) === input ? date : null
}

/** Date → KST `datetime-local` 입력값 */
function toKstDateTimeLocalValue(date: Date): string {
	return toKstClock(date).toISOString().slice(0, 16)
}

/**
 * `<input type="time">` 값(`HH:mm`)을 기준일(기본: 지금)의 KST 날짜와 합쳐
 * `datetime-local` 형식(`YYYY-MM-DDTHH:mm`)으로 만든다. 잘못된 형식이면 null.
 */
function buildKstDateTimeLocalFromTime(time: string, baseDate: Date = new Date()): string | null {
	const match = /^((?:[01]\d|2[0-3]):[0-5]\d)(?::\d{2})?$/.exec(time.trim())
	return match ? `${formatKstDate(baseDate)}T${match[1]}` : null
}

/** Date → KST 달력 날짜 라벨 (`YYYY-MM-DD`) */
function formatKstDate(date: Date | string = new Date()): string {
	return toKstClock(toDate(date)).toISOString().slice(0, 10)
}

/** RSC → 클라로 넘어온 Date|ISO 문자열을 Date로 통일 */
function toDate(value: Date | string): Date {
	return value instanceof Date ? value : new Date(value)
}

/** Date → 한국어 짧은 일시 (KST) */
function formatKstDateTime(date: Date | string): string {
	return new Intl.DateTimeFormat('ko-KR', {
		timeZone: 'Asia/Seoul',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		hour12: false
	}).format(toDate(date))
}

export {
	buildKstDateTimeLocalFromTime,
	formatKstDate,
	formatKstDateTime,
	getKstDayRange,
	getKstMonthRange,
	getKstWeekRange,
	getKstYmd,
	parseKstDateTimeLocal,
	toDate,
	toKstDateTimeLocalValue
}
