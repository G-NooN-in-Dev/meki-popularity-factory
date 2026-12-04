import { Button } from '@shared/ui/button'

import PageShell from '@/components/page-shell'

function HomePage() {
	return (
		<PageShell>
			<div className="flex flex-1 flex-col items-start justify-center gap-6 py-16">
				<p className="text-muted-foreground text-sm tracking-wide uppercase">Hello</p>
				<h1 className="text-4xl font-semibold tracking-tight">안녕하세요</h1>
				<p className="text-muted-foreground max-w-xl text-base leading-7">어블룸 엔터테인먼트 입니다.</p>
				<Button>테스트 중</Button>
			</div>
		</PageShell>
	)
}

export default HomePage
