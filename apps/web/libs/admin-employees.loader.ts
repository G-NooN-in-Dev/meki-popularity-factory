import type { Employee } from '@/libs/employees'
import { getEmployees } from '@/libs/employees.server'

type AdminEmployeesPageData = {
	employees: Employee[]
}

/** 관리자 사원 리스트용 데이터 */
async function loadAdminEmployeesPage(): Promise<AdminEmployeesPageData> {
	const employees = await getEmployees()
	return { employees }
}

export { loadAdminEmployeesPage }
export type { AdminEmployeesPageData }
