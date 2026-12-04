import { Button } from '@shared/ui/button'
import Link from 'next/link'

import PageShell from '@/components/page-shell'

function HomePage() {
	return (
		<PageShell>
			<div className="flex flex-1 flex-col items-center justify-center gap-6 py-16">
				<p className="text-muted-foreground text-sm tracking-widest uppercase">Welcome</p>
				<h1 className="text-4xl font-semibold tracking-tight">안녕하세요</h1>
				<p className="text-muted-foreground max-w-xl text-base/7">어블룸 엔터테인먼트 입니다</p>
				<Button>추가 예정입니다</Button>
				<Link href="/admin" className="text-muted-foreground text-sm hover:underline">
					<Button variant="outline">(임시) 관리자용</Button>
				</Link>
			</div>
		</PageShell>
	)
}

export default HomePage
