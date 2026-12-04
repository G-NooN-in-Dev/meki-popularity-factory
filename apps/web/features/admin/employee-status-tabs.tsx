'use client'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@shared/ui/tabs'
import { cn } from '@shared/ui/utils'

import EmployeeList from '@/features/admin/employee-list'
import { type EmployeeStatus, isEmployeeStatusWithReason } from '@/libs/employee-constants'
import type { Employee } from '@/libs/employees.server'

type EmployeeStatusTabsProps = {
	employees: Employee[]
}

function filterByStatus(employees: Employee[], status: EmployeeStatus) {
	return employees.filter((employee) => employee.status === status)
}

const tabItems = [
	{
		value: 'active',
		label: '재직 사원',
		emptyMessage: '재직 중인 사원이 없습니다.',
		triggerClassName:
			'bg-success/10 text-success hover:border-success hover:bg-success/15 data-active:border-success data-active:bg-success/25 data-active:text-success dark:bg-success/15 dark:hover:bg-success/25 dark:data-active:bg-success/35'
	},
	{
		value: 'absent',
		label: '휴직 사원',
		emptyMessage: '휴직 중인 사원이 없습니다.',
		triggerClassName:
			'bg-warning/10 text-warning hover:border-warning hover:bg-warning/15 data-active:border-warning data-active:bg-warning/25 data-active:text-warning dark:bg-warning/15 dark:hover:bg-warning/25 dark:data-active:bg-warning/35'
	},
	{
		value: 'retired',
		label: '퇴직 사원',
		emptyMessage: '퇴직한 사원이 없습니다.',
		triggerClassName:
			'bg-destructive/10 text-destructive hover:border-destructive hover:bg-destructive/15 data-active:border-destructive data-active:bg-destructive/25 data-active:text-destructive dark:bg-destructive/15 dark:hover:bg-destructive/25 dark:data-active:bg-destructive/35'
	}
] as const satisfies ReadonlyArray<{
	value: EmployeeStatus
	label: string
	emptyMessage: string
	triggerClassName: string
}>

/** 재직 / 휴직 / 퇴직 상태별 사원 목록 탭 */
function EmployeeStatusTabs({ employees }: EmployeeStatusTabsProps) {
	return (
		<Tabs defaultValue="active" className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden">
			<TabsList className="h-auto shrink-0 gap-2 overflow-visible bg-transparent p-0.5 **:data-[slot=tabs-indicator]:hidden">
				{tabItems.map((tab) => {
					const { label, triggerClassName, value } = tab
					return (
						<TabsTrigger
							key={value}
							value={value}
							className={cn(
								'rounded-md border border-transparent px-3 transition-all duration-300 ease-in-out hover:scale-110 data-active:scale-110 data-active:shadow-none',
								triggerClassName
							)}
						>
							{label}
						</TabsTrigger>
					)
				})}
			</TabsList>

			{tabItems.map((tab) => {
				const { emptyMessage, value } = tab
				return (
					<TabsContent key={value} value={value} className="flex min-h-0 flex-1 flex-col overflow-hidden">
						<EmployeeList
							employees={filterByStatus(employees, value)}
							emptyMessage={emptyMessage}
							showStatusReason={isEmployeeStatusWithReason(value)}
						/>
					</TabsContent>
				)
			})}
		</Tabs>
	)
}

export default EmployeeStatusTabs
export type { EmployeeStatusTabsProps }
