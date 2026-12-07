import { Button } from '@shared/ui/button'
import { Separator } from '@shared/ui/separator'
import type { Metadata } from 'next'
import Link from 'next/link'

import PageShell from '@/components/page-shell'
import HomeNotice from '@/features/home/home-notice'
import { loadHomePage } from '@/libs/home.loader'
import { PAGE_META } from '@/libs/page-meta-constants'

// 루트 title.template이 붙지 않도록 absolute로 기본 사이트 제목을 유지합니다.
export const metadata: Metadata = {
	title: { absolute: PAGE_META.home.title },
	description: PAGE_META.home.description
}

async function HomePage() {
	const { notice } = await loadHomePage()
	const noticeBody = notice?.body.trim() ?? ''

	return (
		<PageShell>
			<div className="flex flex-1 flex-col items-center justify-center gap-10 py-16">
				<div className="flex flex-col items-center gap-6">
					<p className="text-muted-foreground text-sm tracking-widest uppercase">Welcome</p>
					<h1 className="text-4xl font-semibold tracking-tight">안녕하세요</h1>
					<h3 className="text-muted-foreground max-w-xl text-lg/7 font-semibold">어블룸 엔터테인먼트 입니다</h3>
					<div className="grid w-full grid-cols-2 gap-2">
						<Link href="/employee" className="text-muted-foreground w-full text-sm hover:underline">
							<Button variant="default" className="border-border w-full border opacity-85 hover:scale-105">
								사원 페이지
							</Button>
						</Link>
						<Link href="/admin" className="text-muted-foreground w-full text-sm hover:underline">
							<Button variant="secondary" className="border-border w-full border hover:scale-105">
								관리자 페이지
							</Button>
						</Link>
					</div>
					<Separator />
					{noticeBody ? <HomeNotice body={noticeBody} /> : null}
				</div>
			</div>
		</PageShell>
	)
}

export default HomePage
