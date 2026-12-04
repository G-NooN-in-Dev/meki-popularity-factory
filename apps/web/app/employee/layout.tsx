import type { PropsWithChildren } from 'react'

import EmployeeShell from '@/features/employee/employee-shell'

function EmployeeLayout({ children }: PropsWithChildren) {
	return <EmployeeShell>{children}</EmployeeShell>
}

export default EmployeeLayout
