type PageHeadingProps = {
	title: string
	description?: string
}

/** 페이지 상단 제목. 로딩 화면과 본문이 같은 제목을 쓰도록 한곳에 둔다. */
function PageHeading({ title, description }: PageHeadingProps) {
	return (
		<div className="flex flex-col gap-2">
			<h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
			{description ? <p className="text-muted-foreground text-sm">{description}</p> : null}
		</div>
	)
}

export default PageHeading
export type { PageHeadingProps }
