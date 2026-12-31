import '@/global.css'

import { Analytics } from '@vercel/analytics/next'
import type { Metadata } from 'next'
import type { PropsWithChildren } from 'react'

import { AppToaster } from '@/components/app-toaster'
import { ThemeProvider } from '@/components/theme-provider'
import { SITE_DESCRIPTION, SITE_IMAGE, SITE_NAME, SITE_URL } from '@/libs/site-constants'

export const metadata: Metadata = {
	metadataBase: new URL(SITE_URL),
	title: {
		default: SITE_NAME,
		template: `%s | ${SITE_NAME}`
	},
	description: SITE_DESCRIPTION,
	icons: {
		icon: SITE_IMAGE,
		apple: SITE_IMAGE
	},
	// title/description은 각 page의 metadata를 쓰고, 여기선 공통 OG만 둡니다.
	openGraph: {
		siteName: SITE_NAME,
		images: [{ url: SITE_IMAGE, alt: SITE_NAME }],
		locale: 'ko_KR',
		type: 'website'
	}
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
