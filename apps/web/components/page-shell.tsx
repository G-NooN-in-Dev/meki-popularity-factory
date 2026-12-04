import { type PropsWithChildren } from 'react'

import { ThemeToggle } from '@/components/theme-toggle'

function PageShell({ children }: PropsWithChildren) {
	return (
		<div className="min-h-screen-safe flex w-full min-w-0 flex-1 font-sans">
			<main className="flex w-full min-w-0 flex-1">
				<div className="max-w-content relative container mx-auto flex w-full min-w-0 flex-col px-4 py-8 md:px-6">
					<div className="absolute top-4 right-4 z-50 md:right-6">
						<ThemeToggle />
					</div>
					{children}
				</div>
			</main>
		</div>
	)
}

export default PageShell
