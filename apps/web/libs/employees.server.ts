import { asc, eq } from 'drizzle-orm'

import { getDb } from '@/libs/db.server'
import { employees } from '@/libs/db/schema'
import type { EmployeeStatus } from '@/libs/employee-constants'

type Employee = typeof employees.$inferSelect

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

/** 사원 목록 (ID순) */
async function getEmployees(): Promise<Employee[]> {
	const db = getDb()
	return db.select().from(employees).orderBy(asc(employees.id))
}

/** 사원 등록 */
async function createEmployee(input: CreateEmployeeInput): Promise<Employee> {
	const db = getDb()
	const [employee] = await db
		.insert(employees)
		.values({
			name: input.name,
			star: input.star,
			note: input.note,
			status: 'active',
			statusReason: ''
		})
		.returning()

	if (!employee) {
		throw new Error('사원 등록 결과를 받지 못했습니다.')
	}

	return employee
}

/** 사원 정보·상태 수정 */
async function updateEmployee(input: UpdateEmployeeInput): Promise<UpdateEmployeeResult> {
	const db = getDb()
	const [existing] = await db.select().from(employees).where(eq(employees.id, input.id)).limit(1)

	if (!existing) {
		throw new Error('사원을 찾을 수 없습니다.')
	}

	const [employee] = await db
		.update(employees)
		.set({
			name: input.name,
			star: input.star,
			status: input.status,
			statusReason: input.statusReason,
			note: input.note
		})
		.where(eq(employees.id, input.id))
		.returning()

	if (!employee) {
		throw new Error('사원 수정 결과를 받지 못했습니다.')
	}

	return { employee, previousStatus: existing.status }
}

export { createEmployee, getEmployees, updateEmployee }
export type { CreateEmployeeInput, Employee, UpdateEmployeeInput, UpdateEmployeeResult }
