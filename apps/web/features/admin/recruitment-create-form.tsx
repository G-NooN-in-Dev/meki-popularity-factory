'use client'

import { Badge } from '@shared/ui/badge'
import { Button } from '@shared/ui/button'
import {
	Combobox,
	ComboboxChip,
	ComboboxChips,
	ComboboxChipsInput,
	ComboboxContent,
	ComboboxEmpty,
	ComboboxItem,
	ComboboxList,
	ComboboxValue,
	useComboboxAnchor
} from '@shared/ui/combobox'
import { Label } from '@shared/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@shared/ui/select'
import { Spinner } from '@shared/ui/spinner'
import { Textarea } from '@shared/ui/textarea'
import { useId } from 'react'

import type { CreateRecruitmentState } from '@/app/admin/recruitment/actions'
import type { Employee } from '@/libs/employees'
import { formatKstDate } from '@/libs/kst-date'
import { RECRUITMENT_CAPACITY_OPTIONS, RECRUITMENT_DESCRIPTION_MAX } from '@/libs/recruitment-constants'

const TIME_HOURS = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0'))
const TIME_MINUTES = Array.from({ length: 60 }, (_, minute) => String(minute).padStart(2, '0'))

type RecruitmentCreateFormProps = {
	/** 모바일/데스크탑 동시 마운트 시 라벨 id 충돌 방지 */
	idPrefix: string
	activeEmployees: Employee[]
	recruitmentId: number | null
	startsAt: string
	opensAt: string
	capacity: string
	description: string
	preferredMembers: Employee[]
	state: CreateRecruitmentState
	pending: boolean
	canSubmit: boolean
	onStartsAtChange: (value: string) => void
	onOpensAtChange: (value: string) => void
	onCapacityChange: (value: string | null) => void
	onDescriptionChange: (value: string) => void
	onPreferredMembersChange: (next: Employee[] | null | undefined) => void
	onSubmit: (formData: FormData) => void
	onDeleteClick?: () => void
	/** Drawer Content. 있으면 Select/Combobox 옵션을 그 안으로 포털 */
	selectPortalContainer?: HTMLElement | null
	className?: string
}

type TimeHmSelectProps = {
	id: string
	value: string
	onChange: (value: string) => void
	disabled?: boolean
	invalid?: boolean
	/** Drawer일 때 Select 모달 끄고 포털 컨테이너 지정 */
	inDrawer?: boolean
	portalContainer?: HTMLElement | null
}

function parseHm(value: string): { hour: string | null; minute: string | null } {
	const match = /^(\d{2}):(\d{2})$/.exec(value)

	if (!match) {
		return { hour: null, minute: null }
	}

	return { hour: match[1] ?? null, minute: match[2] ?? null }
}

/** 시·분만 선택. 초는 항상 00으로 취급한다. */
function TimeHmSelect({
	id,
	value,
	onChange,
	disabled = false,
	invalid = false,
	inDrawer = false,
	portalContainer
}: TimeHmSelectProps) {
	const { hour, minute } = parseHm(value)

	function setHour(next: string | null) {
		if (!next) {
			onChange(minute ? `00:${minute}` : '')
			return
		}

		onChange(`${next}:${minute ?? '00'}`)
	}

	function setMinute(next: string | null) {
		if (!next) {
			onChange(hour ? `${hour}:00` : '')
			return
		}

		onChange(`${hour ?? '00'}:${next}`)
	}

	return (
		<div className="flex items-center gap-2">
			<Select value={hour} onValueChange={setHour} disabled={disabled} modal={!inDrawer}>
				<SelectTrigger id={id} className="w-24" aria-invalid={invalid || undefined}>
					<SelectValue placeholder="시" />
				</SelectTrigger>
				<SelectContent alignItemWithTrigger={false} className="max-h-72" container={portalContainer ?? undefined}>
					{TIME_HOURS.map((item) => (
						<SelectItem key={item} value={item}>
							{item}시
						</SelectItem>
					))}
				</SelectContent>
			</Select>
			<span className="text-muted-foreground text-sm" aria-hidden>
				:
			</span>
			<Select value={minute} onValueChange={setMinute} disabled={disabled} modal={!inDrawer}>
				<SelectTrigger className="w-24" aria-label="분" aria-invalid={invalid || undefined}>
					<SelectValue placeholder="분" />
				</SelectTrigger>
				<SelectContent alignItemWithTrigger={false} className="max-h-72" container={portalContainer ?? undefined}>
					{TIME_MINUTES.map((item) => (
						<SelectItem key={item} value={item}>
							{item}분
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</div>
	)
}

/** 모집공고 생성·수정 폼 필드 (데스크탑 사이드 · 모바일 Drawer 공통) */
function RecruitmentCreateForm({
	idPrefix,
	activeEmployees,
	recruitmentId,
	startsAt,
	opensAt,
	capacity,
	description,
	preferredMembers,
	state,
	pending,
	canSubmit,
	onStartsAtChange,
	onOpensAtChange,
	onCapacityChange,
	onDescriptionChange,
	onPreferredMembersChange,
	onSubmit,
	onDeleteClick,
	selectPortalContainer,
	className
}: RecruitmentCreateFormProps) {
	const isEdit = recruitmentId !== null
	const preferredMembersAnchor = useComboboxAnchor()
	const preferredMembersInputId = useId()
	const todayLabel = formatKstDate()
	const capacityValue = Number(capacity)
	const recruitSlots = capacityValue - preferredMembers.length
	const atCapacity = preferredMembers.length >= capacityValue
	const inDrawer = Boolean(selectPortalContainer)
	const sortedActiveEmployees = [...activeEmployees].sort((a, b) => a.name.localeCompare(b.name, 'ko'))

	const startsAtId = `${idPrefix}-recruitment-starts-at`
	const opensAtId = `${idPrefix}-recruitment-opens-at`
	const capacityId = `${idPrefix}-recruitment-capacity`
	const descriptionId = `${idPrefix}-recruitment-description`

	return (
		<form action={onSubmit} className={className ?? 'flex flex-col gap-6'}>
			{recruitmentId !== null ? <input type="hidden" name="recruitmentId" value={recruitmentId} /> : null}
			<div className="flex flex-col gap-4">
				<div className="flex flex-col gap-2">
					<Label htmlFor={startsAtId}>시작시간</Label>
					<p className="text-muted-foreground text-xs">인기도 작업을 시작할 시간을 설정해주세요.</p>
					<div className="flex flex-wrap items-center gap-2">
						<Badge variant="default" className="h-8 text-sm">
							{todayLabel}
						</Badge>
						<TimeHmSelect
							id={startsAtId}
							value={startsAt}
							onChange={onStartsAtChange}
							disabled={pending}
							invalid={state.field === 'startsAt'}
							inDrawer={inDrawer}
							portalContainer={selectPortalContainer}
						/>
					</div>
				</div>

				<div className="flex flex-col gap-2">
					<Label htmlFor={opensAtId}>모집시간</Label>
					<p className="text-muted-foreground text-xs">모집링크를 오픈할 시간을 설정해주세요.</p>
					<div className="flex flex-wrap items-center gap-2">
						<Badge variant="default" className="h-8 text-sm">
							{todayLabel}
						</Badge>
						<TimeHmSelect
							id={opensAtId}
							value={opensAt}
							onChange={onOpensAtChange}
							disabled={pending}
							invalid={state.field === 'opensAt'}
							inDrawer={inDrawer}
							portalContainer={selectPortalContainer}
						/>
					</div>
				</div>

				<div className="flex flex-col gap-2">
					<Label htmlFor={capacityId}>모집인원</Label>
					<input type="hidden" name="capacity" value={capacity} />
					<Select value={capacity} onValueChange={onCapacityChange} disabled={pending} modal={!inDrawer}>
						<SelectTrigger
							id={capacityId}
							className="w-32"
							aria-invalid={state.field === 'capacity' ? true : undefined}
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent container={selectPortalContainer ?? undefined}>
							{RECRUITMENT_CAPACITY_OPTIONS.map((option) => (
								<SelectItem key={option} value={String(option)}>
									{option}명
								</SelectItem>
							))}
						</SelectContent>
					</Select>
					<p className="text-sm">
						총 {capacityValue}명 · 우대 {preferredMembers.length}명 · 남은 모집 {recruitSlots}명
					</p>
					{preferredMembers.map((employee) => (
						<input key={employee.id} type="hidden" name="preferredMemberIds" value={employee.id} />
					))}
					{activeEmployees.length === 0 ? (
						<p className="text-muted-foreground text-sm">재직 사원이 없습니다.</p>
					) : (
						<>
							<Label htmlFor={preferredMembersInputId} className="sr-only">
								우대 멤버 검색
							</Label>
							<Combobox
								multiple
								items={sortedActiveEmployees}
								value={preferredMembers}
								onValueChange={onPreferredMembersChange}
								itemToStringValue={(employee) => employee.name}
								isItemEqualToValue={(item, value) => item.id === value.id}
								disabled={pending}
								modal={!inDrawer}
							>
								<ComboboxChips
									ref={preferredMembersAnchor}
									aria-invalid={state.field === 'preferredMembers' ? true : undefined}
									aria-label={
										preferredMembers.length > 0 ? `선택된 우대 멤버 ${preferredMembers.length}명` : '우대 멤버 선택'
									}
								>
									<ComboboxValue>
										{preferredMembers.map((employee) => (
											<ComboboxChip key={employee.id} aria-label={employee.name}>
												{employee.name}
											</ComboboxChip>
										))}
									</ComboboxValue>
									<ComboboxChipsInput
										id={preferredMembersInputId}
										placeholder={atCapacity ? '모집인원 한도에 도달했습니다' : '이름으로 검색해 우대 멤버 추가'}
										disabled={pending || atCapacity}
									/>
								</ComboboxChips>
								<ComboboxContent
									anchor={preferredMembersAnchor}
									className="max-h-[min(18rem,var(--available-height))]"
									container={selectPortalContainer ?? undefined}
								>
									<ComboboxEmpty>검색 결과가 없습니다.</ComboboxEmpty>
									<ComboboxList>
										{(employee: Employee) => {
											const selected = preferredMembers.some((member) => member.id === employee.id)
											const itemDisabled = atCapacity && !selected

											return (
												<ComboboxItem key={employee.id} value={employee} disabled={itemDisabled}>
													{employee.name}
												</ComboboxItem>
											)
										}}
									</ComboboxList>
								</ComboboxContent>
							</Combobox>
							<p className="text-muted-foreground text-xs">
								이름을 검색해 선택하면 위에 칩으로 표시됩니다. 최대 {capacityValue}명. 우대 멤버 취소는 관리자가 직접
								처리합니다.
							</p>
						</>
					)}

					{state.field === 'preferredMembers' || state.field === 'capacity' ? (
						<p className="text-destructive text-xs">{state.error}</p>
					) : null}
				</div>

				<div className="flex flex-col gap-2">
					<Label htmlFor={descriptionId}>설명</Label>
					<Textarea
						id={descriptionId}
						name="description"
						rows={6}
						maxLength={RECRUITMENT_DESCRIPTION_MAX}
						disabled={pending}
						placeholder="모집공고 내용을 입력해 주세요."
						value={description}
						onChange={(event) => onDescriptionChange(event.target.value)}
						aria-invalid={state.field === 'description' ? true : undefined}
						className="resize-none"
					/>
					<p className="text-muted-foreground text-right text-xs">
						{description.length.toLocaleString('ko-KR')} / {RECRUITMENT_DESCRIPTION_MAX.toLocaleString('ko-KR')}
					</p>
				</div>
			</div>

			<div className="flex items-center gap-2">
				<Button type="submit" disabled={!canSubmit || pending}>
					{pending ? (
						<>
							{isEdit ? '처리 중' : '생성 중'}
							<Spinner />
						</>
					) : isEdit ? (
						'수정하기'
					) : (
						'생성하기'
					)}
				</Button>
				{isEdit && onDeleteClick ? (
					<Button type="button" variant="destructive" disabled={pending} onClick={onDeleteClick}>
						삭제하기
					</Button>
				) : null}
			</div>
		</form>
	)
}

export default RecruitmentCreateForm
export type { RecruitmentCreateFormProps }
