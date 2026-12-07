import '@/global.css'

import { Analytics } from '@vercel/analytics/next'
import type { Metadata } from 'next'
import type { PropsWithChildren } from 'react'

import { AppToaster } from '@/components/app-toaster'
import { ThemeProvider } from '@/components/theme-provider'

export const metadata: Metadata = {
	title: {
		default: '어블룸 엔터테인먼트',
		template: '%s | 어블룸 엔터테인먼트'
	},
	description: '어블룸 엔터테인먼트'
}

function RootLayout({ children }: PropsWithChildren) {
	return (
		<html lang="ko" className="h-full antialiased" suppressHydrationWarning>
			<body className="bg-background text-foreground relative flex min-h-full w-full min-w-0 flex-col">
				<ThemeProvider attribute="class" defaultTheme="system" enableSystem storageKey="meki-theme">
					{children}
					<AppToaster />
				</ThemeProvider>
				<Analytics />
			</body>
		</html>
	)
}

export default RootLayout
