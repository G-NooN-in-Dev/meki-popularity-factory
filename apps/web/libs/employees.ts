import type { EmployeeStatus } from '@/libs/employee-constants'

/** 사원 행 (클라·서버 공용 DTO). 스키마 `employees` 와 동일 형태 */
type Employee = {
	id: number
	name: string
	star: number
	status: EmployeeStatus
	statusReason: string
	note: string
	listOrder: number
}

export type { Employee }
