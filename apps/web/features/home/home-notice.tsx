'use client'

import { Button } from '@shared/ui/button'
import { useEffect, useRef, useState } from 'react'

import { splitNoticeParagraphs } from '@/libs/notice-paragraphs'

/** 접힌 상태 최대 높이(px) */
const COLLAPSED_MAX_HEIGHT_PX = 100

type HomeNoticeProps = {
	body: string
}

function HomeNotice({ body }: HomeNoticeProps) {
	const paragraphs = splitNoticeParagraphs(body)
	const contentRef = useRef<HTMLDivElement>(null)
	const [expanded, setExpanded] = useState(false)
	const [needsExpand, setNeedsExpand] = useState(false)

	useEffect(() => {
		const el = contentRef.current
		if (!el) return

		const measure = () => {
			setNeedsExpand(el.scrollHeight > COLLAPSED_MAX_HEIGHT_PX + 1)
		}

		measure()

		const observer = new ResizeObserver(measure)
		observer.observe(el)
		return () => observer.disconnect()
	}, [body])

	if (paragraphs.length === 0) {
		return null
	}

	const showToggle = needsExpand
	const isCollapsed = showToggle && !expanded

	return (
		<section aria-label="공지" className="flex w-full max-w-md flex-col items-center gap-3 text-center">
			<div className="relative w-full">
				<div
					ref={contentRef}
					id="home-notice-content"
					className="flex flex-col gap-3 overflow-hidden transition-[max-height] duration-1000 ease-in-out"
					style={{ maxHeight: isCollapsed ? COLLAPSED_MAX_HEIGHT_PX : 2000 }}
				>
					{paragraphs.map((paragraph, index) => (
						<p key={index} className="text-muted-foreground text-base/7 whitespace-pre-wrap">
							{paragraph}
						</p>
					))}
				</div>

				{/* 접힌 상태: 하단 흐림 + 페이드 */}
				{isCollapsed ? (
					<div
						aria-hidden
						className="from-background via-background/80 pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t to-transparent [mask-image:linear-gradient(to_top,black_55%,transparent)] backdrop-blur-[1.5px]"
					/>
				) : null}
			</div>

			{showToggle ? (
				<Button
					type="button"
					variant="default"
					aria-expanded={expanded}
					aria-controls="home-notice-content"
					className="w-full opacity-70"
					onClick={() => setExpanded((prev) => !prev)}
				>
					{expanded ? '접기' : '펼치기'}
				</Button>
			) : null}
		</section>
	)
}

export default HomeNotice
