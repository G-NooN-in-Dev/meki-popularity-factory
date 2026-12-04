import { Button } from '@shared/ui/button'

function HomePage() {
	return (
		<main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start justify-center gap-6 px-6 py-24">
			<p className="text-muted-foreground text-sm tracking-wide uppercase">meki-popularity-factory</p>
			<h1 className="text-4xl font-semibold tracking-tight">골격 준비 완료</h1>
			<p className="text-muted-foreground max-w-xl text-base leading-7">
				pnpm + Turborepo + Next.js 16 골격입니다. 기획이 확정되면 이 앱(`apps/web`)부터 기능을 붙이면 됩니다.
			</p>
			<Button>@shared/ui 연결 확인</Button>
		</main>
	)
}

export default HomePage
