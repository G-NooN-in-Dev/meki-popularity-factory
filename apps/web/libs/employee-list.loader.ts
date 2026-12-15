import type { Employee } from '@/libs/employees'
import { getEmployees } from '@/libs/employees.server'

type EmployeeListPageData = {
	employees: Employee[]
}

/** 사원 페이지 — 재직 중인 사원만 */
async function loadEmployeeListPage(): Promise<EmployeeListPageData> {
	const all = await getEmployees()
	const employees = all.filter((employee) => employee.status === 'active')
	return { employees }
}

export { loadEmployeeListPage }
export type { EmployeeListPageData }
