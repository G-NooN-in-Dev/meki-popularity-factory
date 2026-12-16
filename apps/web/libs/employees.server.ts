import { asc, eq, max } from 'drizzle-orm'

import { getDb } from '@/libs/db.server'
import { employees } from '@/libs/db/schema'
import type { EmployeeStatus } from '@/libs/employee-constants'
import type { Employee } from '@/libs/employees'

type CreateEmployeeInput = {
	name: string
	star: number
	note: string
}

type UpdateEmployeeInput = {
	id: number
	name: string
	star: number
	status: EmployeeStatus
	statusReason: string
	note: string
}

type UpdateEmployeeResult = {
	employee: Employee
	previousStatus: EmployeeStatus
}

type EmployeesDb = ReturnType<typeof getDb>

/** 다음 목록 순서 = 현재 최대 listOrder + 1 */
async function getNextListOrder(db: EmployeesDb): Promise<number> {
	const [row] = await db.select({ maxOrder: max(employees.listOrder) }).from(employees)
	return (row?.maxOrder ?? 0) + 1
}

/** 사원 목록 (listOrder순, 동점이면 id순) */
async function getEmployees(): Promise<Employee[]> {
	const db = getDb()
	return db.select().from(employees).orderBy(asc(employees.listOrder), asc(employees.id))
}

/** 사원 등록 — 목록 맨 아래 */
async function createEmployee(input: CreateEmployeeInput): Promise<Employee> {
	const db = getDb()
	const listOrder = await getNextListOrder(db)
	const [employee] = await db
		.insert(employees)
		.values({
			name: input.name,
			star: input.star,
			note: input.note,
			status: 'active',
			statusReason: '',
			listOrder
		})
		.returning()

	if (!employee) {
		throw new Error('사원 등록 결과를 받지 못했습니다.')
	}

	return employee
}

/** 사원 정보·상태 수정. 휴직/퇴직 → 재직이면 listOrder를 새로 부여 */
async function updateEmployee(input: UpdateEmployeeInput): Promise<UpdateEmployeeResult> {
	const db = getDb()
	const [existing] = await db.select().from(employees).where(eq(employees.id, input.id)).limit(1)

	if (!existing) {
		throw new Error('사원을 찾을 수 없습니다.')
	}

	const isReinstating = existing.status !== 'active' && input.status === 'active'
	const listOrder = isReinstating ? await getNextListOrder(db) : existing.listOrder

	const [employee] = await db
		.update(employees)
		.set({
			name: input.name,
			star: input.star,
			status: input.status,
			statusReason: input.statusReason,
			note: input.note,
			listOrder
		})
		.where(eq(employees.id, input.id))
		.returning()

	if (!employee) {
		throw new Error('사원 수정 결과를 받지 못했습니다.')
	}

	return { employee, previousStatus: existing.status }
}

export { createEmployee, getEmployees, updateEmployee }
