'use client'

import { Drawer as DrawerPrimitive } from '@base-ui/react/drawer'
import { type ComponentProps } from 'react'

import { cn } from './lib/utils'

/**
 * 하단 시트 Drawer.
 * AlertDialog·Dialog·Select와 같은 Base UI 기반이어야 모달 레이어(포인터·포커스)가 충돌하지 않습니다.
 */
function Drawer({ ...props }: DrawerPrimitive.Root.Props) {
	return <DrawerPrimitive.Root data-slot="drawer" {...props} />
}

function DrawerTrigger({ className, ...props }: DrawerPrimitive.Trigger.Props) {
	return <DrawerPrimitive.Trigger data-slot="drawer-trigger" className={cn('cursor-pointer', className)} {...props} />
}

function DrawerPortal({ ...props }: DrawerPrimitive.Portal.Props) {
	return <DrawerPrimitive.Portal data-slot="drawer-portal" {...props} />
}

function DrawerClose({ className, ...props }: DrawerPrimitive.Close.Props) {
	return <DrawerPrimitive.Close data-slot="drawer-close" className={cn('cursor-pointer', className)} {...props} />
}

function DrawerOverlay({ className, ...props }: DrawerPrimitive.Backdrop.Props) {
	return (
		<DrawerPrimitive.Backdrop
			data-slot="drawer-overlay"
			className={cn(
				// iOS: absolute여야 주소창이 줄어든 뷰포트 전체를 덮습니다
				'fixed inset-0 z-50 min-h-dvh bg-black/10 transition-opacity duration-450 ease-[cubic-bezier(0.32,0.72,0,1)] data-ending-style:opacity-0 data-starting-style:opacity-0 data-swiping:duration-0 supports-backdrop-filter:backdrop-blur-xs supports-[-webkit-touch-callout:none]:absolute',
				className
			)}
			{...props}
		/>
	)
}

function DrawerContent({ className, children, ...props }: DrawerPrimitive.Popup.Props) {
	return (
		<DrawerPortal>
			<DrawerOverlay />
			<DrawerPrimitive.Viewport className="fixed inset-0 z-50 flex items-end justify-center">
				<DrawerPrimitive.Popup
					data-slot="drawer-content"
					className={cn(
						'group/drawer-content bg-popover text-popover-foreground flex max-h-[80vh] w-full translate-y-(--drawer-swipe-movement-y) flex-col rounded-t-xl border-t pb-[env(safe-area-inset-bottom,0px)] text-sm transition-transform duration-450 ease-[cubic-bezier(0.32,0.72,0,1)] outline-none data-ending-style:translate-y-full data-ending-style:duration-[calc(var(--drawer-swipe-strength)*400ms)] data-starting-style:translate-y-full data-swiping:select-none',
						className
					)}
					{...props}
				>
					<div className="bg-muted mx-auto mt-4 h-1.5 w-25 shrink-0 rounded-full" />
					<DrawerPrimitive.Content className="flex min-h-0 flex-1 flex-col">{children}</DrawerPrimitive.Content>
				</DrawerPrimitive.Popup>
			</DrawerPrimitive.Viewport>
		</DrawerPortal>
	)
}

function DrawerHeader({ className, ...props }: ComponentProps<'div'>) {
	return (
		<div
			data-slot="drawer-header"
			className={cn('flex flex-col gap-0.5 p-4 text-center md:gap-1.5 md:text-left', className)}
			{...props}
		/>
	)
}

function DrawerFooter({ className, ...props }: ComponentProps<'div'>) {
	return <div data-slot="drawer-footer" className={cn('mt-auto flex flex-col gap-2 p-4', className)} {...props} />
}

function DrawerTitle({ className, ...props }: DrawerPrimitive.Title.Props) {
	return (
		<DrawerPrimitive.Title
			data-slot="drawer-title"
			className={cn('text-foreground font-medium', className)}
			{...props}
		/>
	)
}

function DrawerDescription({ className, ...props }: DrawerPrimitive.Description.Props) {
	return (
		<DrawerPrimitive.Description
			data-slot="drawer-description"
			className={cn('text-muted-foreground text-sm', className)}
			{...props}
		/>
	)
}

export {
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerOverlay,
	DrawerPortal,
	DrawerTitle,
	DrawerTrigger
}
