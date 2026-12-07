'use client'

import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle
} from '@shared/ui/alert-dialog'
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
import { toast } from '@shared/ui/sonner'
import { Spinner } from '@shared/ui/spinner'
import { Textarea } from '@shared/ui/textarea'
import { useId, useState, useTransition } from 'react'

import {
	createRecruitmentAction,
	type CreateRecruitmentState,
	deleteRecruitmentAction,
	updateRecruitmentAction
} from '@/app/admin/recruitment/actions'
import type { Employee } from '@/libs/employees.server'
import { buildKstDateTimeLocalFromTime, formatKstDate, toKstDateTimeLocalValue } from '@/libs/kst-date'
import type { TodayRecruitmentDetail } from '@/libs/recruitment.server'
import {
	RECRUITMENT_CAPACITY,
	RECRUITMENT_CAPACITY_OPTIONS,
	RECRUITMENT_DESCRIPTION_MAX
} from '@/libs/recruitment-constants'

const initialState = {
	error: null,
	field: null,
	message: null,
	ok: false
} satisfies CreateRecruitmentState

const TIME_HOURS = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0'))
const TIME_MINUTES = Array.from({ length: 60 }, (_, minute) => String(minute).padStart(2, '0'))

type RecruitmentCreateFormProps = {
	activeEmployees: Employee[]
	/** 금일 공고가 있으면 수정 모드 (폼을 현재 값으로 채움) */
	today?: TodayRecruitmentDetail | null
}

type TimeHmSelectProps = {
	id: string
	value: string
	onChange: (value: string) => void
	disabled?: boolean
	invalid?: boolean
}

function parseHm(value: string): { hour: string | null; minute: string | null } {
	const match = /^(\d{2}):(\d{2})$/.exec(value)

	if (!match) {
		return { hour: null, minute: null }
	}

	return { hour: match[1] ?? null, minute: match[2] ?? null }
}

/** 시·분만 선택. 초는 항상 00으로 취급한다. */
function TimeHmSelect({ id, value, onChange, disabled = false, invalid = false }: TimeHmSelectProps) {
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
			<Select value={hour} onValueChange={setHour} disabled={disabled}>
				<SelectTrigger id={id} className="w-24" aria-invalid={invalid || undefined}>
					<SelectValue placeholder="시" />
				</SelectTrigger>
				<SelectContent alignItemWithTrigger={false} className="max-h-72">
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
			<Select value={minute} onValueChange={setMinute} disabled={disabled}>
				<SelectTrigger className="w-24" aria-label="분" aria-invalid={invalid || undefined}>
					<SelectValue placeholder="분" />
				</SelectTrigger>
				<SelectContent alignItemWithTrigger={false} className="max-h-72">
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

/** DB 시각 → 폼의 `HH:mm` 값 (KST) */
function toHmValue(date: Date | string): string {
	return toKstDateTimeLocalValue(new Date(date)).slice(11, 16)
}

/** 모집공고 생성·수정 폼 (시작·모집시간 / 우대 멤버 / 설명). 금일 공고가 있으면 수정·삭제 */
function RecruitmentCreateForm({ activeEmployees, today = null }: RecruitmentCreateFormProps) {
	const isEdit = today !== null
	const recruitmentId = today?.recruitment.id ?? null
	const [state, setState] = useState<CreateRecruitmentState>(initialState)
	const [pending, startTransition] = useTransition()
	const [deleteOpen, setDeleteOpen] = useState(false)
	const [startsAt, setStartsAt] = useState(() => (today ? toHmValue(today.recruitment.startsAt) : ''))
	const [opensAt, setOpensAt] = useState(() => (today ? toHmValue(today.recruitment.opensAt) : ''))
	const [capacity, setCapacity] = useState(() => String(today?.recruitment.capacity ?? RECRUITMENT_CAPACITY))
	const [description, setDescription] = useState(() => today?.recruitment.description ?? '')
	const [preferredMembers, setPreferredMembers] = useState<Employee[]>(() => {
		if (!today) {
			return []
		}

		// 좌석 순서대로 우대 멤버를 복원
		return today.members
			.filter((member) => member.role === 'fixed')
			.sort((a, b) => a.seatOrder - b.seatOrder)
			.flatMap((member) => activeEmployees.find((employee) => employee.id === member.employeeId) ?? [])
	})
	const preferredMembersAnchor = useComboboxAnchor()
	const preferredMembersInputId = useId()
	const todayLabel = formatKstDate()
	const capacityValue = Number(capacity)

	const recruitSlots = capacityValue - preferredMembers.length
	const atCapacity = preferredMembers.length >= capacityValue
	const canSubmit = startsAt.length > 0 && opensAt.length > 0 && preferredMembers.length <= capacityValue

	/** 모집공고 생성·수정 */
	function handleSubmit(formData: FormData) {
		const startsAtValue = buildKstDateTimeLocalFromTime(startsAt)
		const opensAtValue = buildKstDateTimeLocalFromTime(opensAt)

		if (startsAtValue) {
			formData.set('startsAt', startsAtValue)
		}

		if (opensAtValue) {
			formData.set('opensAt', opensAtValue)
		}

		startTransition(async () => {
			const result = isEdit
				? await updateRecruitmentAction(state, formData)
				: await createRecruitmentAction(state, formData)

			if (result.ok && result.message) {
				toast.success(result.message)
				setState(result)
				return
			}

			setState(result)

			if (result.error) {
				toast.error(result.error)
			}
		})
	}

	/** 모집공고 삭제 */
	function handleDelete() {
		if (recruitmentId === null) {
			return
		}

		const formData = new FormData()
		formData.set('recruitmentId', String(recruitmentId))

		startTransition(async () => {
			const result = await deleteRecruitmentAction(state, formData)

			setDeleteOpen(false)

			if (result.ok && result.message) {
				toast.success(result.message)
				// 공고가 사라지면 page에서 key가 바뀌어 폼이 빈 생성 모드로 다시 마운트된다.
				return
			}

			setState(result)

			if (result.error) {
				toast.error(result.error)
			}
		})
	}

	function handlePreferredMembersChange(next: Employee[] | null | undefined) {
		const selected = next ?? []

		if (selected.length > capacityValue) {
			return
		}

		setPreferredMembers(selected)
	}

	function handleCapacityChange(next: string | null) {
		if (!next) {
			return
		}

		const nextCapacity = Number(next)
		setCapacity(next)

		if (preferredMembers.length > nextCapacity) {
			setPreferredMembers(preferredMembers.slice(0, nextCapacity))
		}
	}

	return (
		<>
			<form action={handleSubmit} className="flex max-w-2xl flex-col gap-6">
				{recruitmentId !== null ? <input type="hidden" name="recruitmentId" value={recruitmentId} /> : null}
				<div className="flex flex-col gap-4">
					<div className="flex flex-col gap-2">
						<Label htmlFor="recruitment-starts-at">시작시간</Label>
						<p className="text-muted-foreground text-xs">인기도 작업을 시작할 시간을 설정해주세요.</p>
						<div className="flex items-center gap-2">
							<Badge variant="default" className="h-8 text-sm">
								{todayLabel}
							</Badge>
							<TimeHmSelect
								id="recruitment-starts-at"
								value={startsAt}
								onChange={setStartsAt}
								disabled={pending}
								invalid={state.field === 'startsAt'}
							/>
						</div>
					</div>

					<div className="flex flex-col gap-2">
						<Label htmlFor="recruitment-opens-at">모집시간</Label>
						<p className="text-muted-foreground text-xs">모집링크를 오픈할 시간을 설정해주세요.</p>
						<div className="flex items-center gap-2">
							<Badge variant="default" className="h-8 text-sm">
								{todayLabel}
							</Badge>
							<TimeHmSelect
								id="recruitment-opens-at"
								value={opensAt}
								onChange={setOpensAt}
								disabled={pending}
								invalid={state.field === 'opensAt'}
							/>
						</div>
					</div>

					<div className="flex flex-col gap-2">
						<Label htmlFor="recruitment-capacity">모집인원</Label>
						<input type="hidden" name="capacity" value={capacity} />
						<Select value={capacity} onValueChange={handleCapacityChange} disabled={pending}>
							<SelectTrigger
								id="recruitment-capacity"
								className="w-32"
								aria-invalid={state.field === 'capacity' ? true : undefined}
							>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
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
									items={activeEmployees}
									value={preferredMembers}
									onValueChange={handlePreferredMembersChange}
									itemToStringValue={(employee) => employee.name}
									isItemEqualToValue={(item, value) => item.id === value.id}
									disabled={pending}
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
						<Label htmlFor="recruitment-description">설명</Label>
						<Textarea
							id="recruitment-description"
							name="description"
							rows={6}
							maxLength={RECRUITMENT_DESCRIPTION_MAX}
							disabled={pending}
							placeholder="모집공고 내용을 입력해 주세요."
							value={description}
							onChange={(event) => setDescription(event.target.value)}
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
					{isEdit ? (
						<Button type="button" variant="destructive" disabled={pending} onClick={() => setDeleteOpen(true)}>
							삭제하기
						</Button>
					) : null}
				</div>
			</form>
			<AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>오늘의 모집공고를 삭제할까요?</AlertDialogTitle>
						<AlertDialogDescription>
							신청·예비·우대 멤버 배치가 모두 함께 삭제되며 되돌릴 수 없습니다.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel disabled={pending}>닫기</AlertDialogCancel>
						<AlertDialogAction type="button" variant="destructive" disabled={pending} onClick={handleDelete}>
							{pending ? <Spinner /> : '삭제하기'}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	)
}

export default RecruitmentCreateForm
