import '@/global.css'

import type { Metadata } from 'next'
import type { PropsWithChildren } from 'react'

export const metadata: Metadata = {
	title: {
		default: 'Meki Popularity Factory',
		template: '%s | Meki Popularity Factory'
	},
	description: '기획 준비 중'
}

function RootLayout({ children }: PropsWithChildren) {
	return (
		<html lang="ko" className="h-full antialiased">
			<body className="bg-background text-foreground flex min-h-full flex-col">{children}</body>
		</html>
	)
}

export default RootLayout
