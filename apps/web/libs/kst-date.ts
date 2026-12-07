/** Asia/Seoul 오프셋 (분). DST 없음 */
const KST_OFFSET_MINUTES = 9 * 60

type KstDayRange = {
	/** 해당 KST 날짜 00:00:00.000+09:00 */
	start: Date
	/** 다음 KST 날짜 00:00:00.000+09:00 (exclusive) */
	end: Date
}

/** UTC Date → KST 연·월·일 */
function getKstYmd(date: Date) {
	const kstMs = date.getTime() + KST_OFFSET_MINUTES * 60_000
	const kst = new Date(kstMs)

	return {
		year: kst.getUTCFullYear(),
		month: kst.getUTCMonth() + 1,
		day: kst.getUTCDate()
	}
}

/** KST 달력 하루의 [start, end) UTC Date 범위 */
function getKstDayRange(date: Date): KstDayRange {
	const { year, month, day } = getKstYmd(date)
	const start = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0) - KST_OFFSET_MINUTES * 60_000)
	const end = new Date(start.getTime() + 24 * 60 * 60 * 1000)
	return { start, end }
}

/**
 * `<input type="datetime-local">` 값(`YYYY-MM-DDTHH:mm`)을 KST로 해석해 Date로 변환.
 * 잘못된 형식이면 null.
 */
function parseKstDateTimeLocal(value: string): Date | null {
	const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value.trim())

	if (!match) {
		return null
	}

	const year = Number(match[1])
	const month = Number(match[2])
	const day = Number(match[3])
	const hour = Number(match[4])
	const minute = Number(match[5])

	if (
		!Number.isInteger(year) ||
		!Number.isInteger(month) ||
		!Number.isInteger(day) ||
		!Number.isInteger(hour) ||
		!Number.isInteger(minute)
	) {
		return null
	}

	if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) {
		return null
	}

	return new Date(Date.UTC(year, month - 1, day, hour, minute, 0, 0) - KST_OFFSET_MINUTES * 60_000)
}

/** Date → KST `datetime-local` 입력값 */
function toKstDateTimeLocalValue(date: Date): string {
	const { year, month, day } = getKstYmd(date)
	const kstMs = date.getTime() + KST_OFFSET_MINUTES * 60_000
	const kst = new Date(kstMs)
	const hour = kst.getUTCHours()
	const minute = kst.getUTCMinutes()

	const pad = (n: number) => String(n).padStart(2, '0')
	return `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}`
}

/**
 * `<input type="time">` 값(`HH:mm`)을 기준일(기본: 지금)의 KST 날짜와 합쳐
 * `datetime-local` 형식(`YYYY-MM-DDTHH:mm`)으로 만든다. 잘못된 형식이면 null.
 */
function buildKstDateTimeLocalFromTime(time: string, baseDate: Date = new Date()): string | null {
	const match = /^(\d{2}):(\d{2})(?::\d{2})?$/.exec(time.trim())

	if (!match) {
		return null
	}

	const hour = Number(match[1])
	const minute = Number(match[2])

	if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour > 23 || minute > 59) {
		return null
	}

	const { year, month, day } = getKstYmd(baseDate)
	const pad = (n: number) => String(n).padStart(2, '0')
	return `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}`
}

/** Date → KST 달력 날짜 라벨 (`YYYY-MM-DD`) */
function formatKstDate(date: Date | string = new Date()): string {
	const { year, month, day } = getKstYmd(toDate(date))
	const pad = (n: number) => String(n).padStart(2, '0')
	return `${year}-${pad(month)}-${pad(day)}`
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
	getKstYmd,
	parseKstDateTimeLocal,
	toDate,
	toKstDateTimeLocalValue
}
export type { KstDayRange }
