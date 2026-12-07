'use client'

import { cn } from '@shared/ui/utils'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const ADMIN_NAV_ITEMS = [
	{ href: '/admin', label: '오늘의 모집공고', exact: true },
	{ href: '/admin/employees', label: '사원 관리', exact: false },
	{ href: '/admin/recruitment', label: '모집공고 관리', exact: false },
	{ href: '/admin/notice', label: '공지 관리', exact: false }
] as const

function isActivePath(pathname: string, href: string, exact?: boolean) {
	if (exact) {
		return pathname === href
	}

	return pathname === href || pathname.startsWith(`${href}/`)
}

function AdminNav() {
	const pathname = usePathname()

	return (
		<nav aria-label="관리자 메뉴" className="border-border border-b">
			<ul className="max-w-content container mx-auto flex w-full min-w-0 gap-1 overflow-x-auto px-4 md:px-6">
				{ADMIN_NAV_ITEMS.map((item) => {
					const { href, label, exact } = item
					const active = isActivePath(pathname, href, exact)

					return (
						<li key={href}>
							<Link
								href={href}
								aria-current={active ? 'page' : undefined}
								className={cn(
									'inline-flex h-11 items-center border-b-2 px-3 text-sm whitespace-nowrap transition-colors',
									active
										? 'border-foreground text-foreground font-medium'
										: 'text-muted-foreground hover:text-foreground border-transparent'
								)}
							>
								{label}
							</Link>
						</li>
					)
				})}
			</ul>
		</nav>
	)
}

export { AdminNav }
