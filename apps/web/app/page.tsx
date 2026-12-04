import { Button } from '@shared/ui/button'

import { ThemeToggle } from '@/components/theme-toggle'

function HomePage() {
	return (
		<main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start justify-center gap-6 px-6 py-24">
			<div className="flex w-full items-center justify-between gap-4">
				<p className="text-muted-foreground text-sm tracking-wide uppercase">Hello</p>
				<ThemeToggle />
			</div>
			<h1 className="text-4xl font-semibold tracking-tight">안녕하세요</h1>
			<p className="text-muted-foreground max-w-xl text-base leading-7">어블룸 엔터테인먼트 입니다.</p>
			<Button>테스트 중</Button>
		</main>
	)
}

export default HomePage
