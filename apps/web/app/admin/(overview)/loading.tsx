import AdminDashboardSkeleton from '@/components/admin-dashboard-skeleton'
import ContentLoading from '@/components/content-loading'
import { formatKstDate } from '@/libs/kst-date'

const TITLE = '대시보드'
const DESCRIPTION = '전체 사원의 신청이력을 확인합니다.'

function AdminOverviewLoading() {
	return (
		<ContentLoading
			title={TITLE}
			description={DESCRIPTION}
			action={`기준일 ${formatKstDate()}`}
			className="overflow-hidden"
		>
			<AdminDashboardSkeleton />
		</ContentLoading>
	)
}

export default AdminOverviewLoading
export { DESCRIPTION, TITLE }
