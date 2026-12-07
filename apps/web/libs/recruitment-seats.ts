import { RECRUITMENT_CAPACITY, RECRUITMENT_CENTER_LABEL } from '@/libs/recruitment-constants'

type SeatSide = 'left' | 'right'

type SeatPosition = {
	side: SeatSide
	/** 1부터 (위에서부터) */
	row: number
	seatOrder: number
}

type SeatOccupant = {
	employeeId: number
	name: string
	role: 'fixed' | 'applied'
	seatOrder: number
}

type SeatSlot = SeatPosition & {
	occupant: SeatOccupant | null
}

type SeatLayout = {
	centerLabel: string
	/** 각 행 [좌, 우]. 홀수 인원이면 마지막 행의 right는 null */
	rows: Array<{ row: number; left: SeatSlot; right: SeatSlot | null }>
}

/** seatOrder → 좌/우·행 (0=좌1, 1=우1, 2=좌2, …) */
function getSeatPosition(seatOrder: number): SeatPosition {
	const side: SeatSide = seatOrder % 2 === 0 ? 'left' : 'right'
	const row = Math.floor(seatOrder / 2) + 1
	return { side, row, seatOrder }
}

/** 본인원만 ∩ 형태 자리 배치도 생성 (예비는 제외). 홀수 capacity 지원 */
function buildSeatLayout(occupants: SeatOccupant[], capacity = RECRUITMENT_CAPACITY): SeatLayout {
	const byOrder = new Map(occupants.map((occupant) => [occupant.seatOrder, occupant]))
	const rows: SeatLayout['rows'] = []
	const rowCount = Math.ceil(capacity / 2)

	for (let row = 1; row <= rowCount; row += 1) {
		const leftOrder = (row - 1) * 2
		const rightOrder = leftOrder + 1
		const leftPos = getSeatPosition(leftOrder)

		rows.push({
			row,
			left: {
				...leftPos,
				occupant: byOrder.get(leftOrder) ?? null
			},
			right:
				rightOrder < capacity
					? {
							...getSeatPosition(rightOrder),
							occupant: byOrder.get(rightOrder) ?? null
						}
					: null
		})
	}

	return {
		centerLabel: RECRUITMENT_CENTER_LABEL,
		rows
	}
}

export { buildSeatLayout, getSeatPosition }
export type { SeatLayout, SeatOccupant, SeatPosition, SeatSide, SeatSlot }
