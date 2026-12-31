import type { ReactNode } from 'react'

type PageHeadingProps = {
	title: string
	description?: string
	/** 제목 줄 우측 보조 정보 (기준일 등) */
	action?: ReactNode
}

/** 페이지 상단 제목. 로딩 화면과 본문이 같은 제목을 쓰도록 한곳에 둔다. */
function PageHeading({ title, description, action }: PageHeadingProps) {
	return (
		<div className="flex flex-col gap-2">
			<div className="flex items-start justify-between gap-4">
				<h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
				{action ? <div className="text-muted-foreground shrink-0 pt-1 text-sm">{action}</div> : null}
			</div>
			{description ? <p className="text-muted-foreground text-sm">{description}</p> : null}
		</div>
	)
}

export default PageHeading
export type { PageHeadingProps }
