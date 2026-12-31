import { cn } from '@shared/ui/utils'
import type { ReactNode } from 'react'

import PageHeading from '@/components/page-heading'

type ContentLoadingProps = {
	title: string
	description?: string
	action?: ReactNode
	className?: string
	children: ReactNode
}

/**
 * 메뉴 이동 직후 보이는 화면.
 * 제목은 바로 두고, 자식으로 받은 페이지별 스켈레톤을 본문에 둔다.
 */
function ContentLoading({ title, description, action, className, children }: ContentLoadingProps) {
	return (
		<main className={cn('flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto', className)}>
			<PageHeading title={title} description={description} action={action} />
			{children}
		</main>
	)
}

export default ContentLoading
export type { ContentLoadingProps }
