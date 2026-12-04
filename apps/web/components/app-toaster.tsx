'use client'

import { Toaster } from '@shared/ui/sonner'
import { useTheme } from 'next-themes'

/** next-themes 해석값을 `@shared/ui/sonner`에 주입 */
function AppToaster() {
	const { resolvedTheme } = useTheme()

	return <Toaster theme={resolvedTheme === 'dark' ? 'dark' : 'light'} position="top-center" />
}

export { AppToaster }
