import { integer, pgEnum, pgTable, serial, smallint, text, timestamp, unique, varchar } from 'drizzle-orm/pg-core'

/** 사원 상태: 재직 / 휴직 / 퇴직 (서로 배타) */
const employeeStatusEnum = pgEnum('employee_status', ['active', 'absent', 'retired'])

/** 모집 좌석 역할: 우대멤버(fixed) / 신청(본인원) / 예비 */
const recruitmentMemberRoleEnum = pgEnum('recruitment_member_role', ['fixed', 'applied', 'waitlisted'])

const employees = pgTable('employees', {
	id: serial('id').primaryKey(),
	name: varchar('name', { length: 255 }).notNull(),
	star: smallint('star').notNull().default(0),
	status: employeeStatusEnum('status').notNull().default('active'),
	/** 휴직/퇴직 사유 (재직이면 빈 문자열) */
	statusReason: varchar('status_reason', { length: 500 }).notNull().default(''),
	note: varchar('note', { length: 500 }).notNull().default(''),
	/** 목록 표시 순서. 복직 시 새로 부여해 맨 아래로 보냄 */
	listOrder: integer('list_order').notNull().default(0)
})

/**
 * 사이트 공지 — 행은 최대 1개만 유지한다.
 * 장문·여러 문단은 body에 개행으로 저장한다.
 */
const siteNotice = pgTable('site_notice', {
	id: serial('id').primaryKey(),
	body: text('body').notNull().default(''),
	updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
})

/**
 * 모집공고.
 * 화면에는 금일(KST) 공고만 노출한다.
 * 자정이 지난 공고는 최종 배치를 recruitment_results에 남긴 뒤 조회·신청 시 DB에서 삭제된다.
 */
const recruitment = pgTable('recruitment', {
	id: serial('id').primaryKey(),
	/** 실제 작업 시작 시각 */
	startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
	/** 모집(신청) 오픈 시각 */
	opensAt: timestamp('opens_at', { withTimezone: true }).notNull(),
	/** 총 모집 인원(우대멤버 포함). 1~8, 1명 단위 */
	capacity: smallint('capacity').notNull().default(8),
	description: text('description').notNull().default(''),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
})

/**
 * 모집공고 좌석·예비 멤버.
 * 본인원(fixed/applied): seatOrder 0..(capacity-1) 좌→우 교차 배치.
 * 예비(waitlisted): seatOrder capacity, capacity+1, … (예비번호 = 예비 대기열 순번 1, 2, …).
 */
const recruitmentMembers = pgTable(
	'recruitment_members',
	{
		id: serial('id').primaryKey(),
		recruitmentId: integer('recruitment_id')
			.notNull()
			.references(() => recruitment.id, { onDelete: 'cascade' }),
		employeeId: integer('employee_id')
			.notNull()
			.references(() => employees.id),
		role: recruitmentMemberRoleEnum('role').notNull(),
		/** 0-based 채움 순서 (좌1, 우1, 좌2, …) */
		seatOrder: smallint('seat_order').notNull(),
		/** 취소 비밀번호 해시 (신청·예비). 우대는 null — 관리자만 취소. 클라로 내려보내지 않음 */
		cancelPasswordHash: text('cancel_password_hash'),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		unique('recruitment_members_recruitment_employee_uid').on(table.recruitmentId, table.employeeId),
		unique('recruitment_members_recruitment_seat_uid').on(table.recruitmentId, table.seatOrder)
	]
)

/**
 * 삭제된 공고의 최종 배치.
 * 공고 행이 지워져도 유지해 대시보드에서 본인원·예비·우대 횟수를 집계한다.
 * recruitmentId는 삭제된 공고를 가리키므로 FK를 두지 않는다.
 */
const recruitmentResults = pgTable(
	'recruitment_results',
	{
		id: serial('id').primaryKey(),
		recruitmentId: integer('recruitment_id').notNull(),
		employeeId: integer('employee_id')
			.notNull()
			.references(() => employees.id),
		role: recruitmentMemberRoleEnum('role').notNull(),
		/** 공고 시작 시각. 주간·월간 집계의 기준일이다 */
		startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
		settledAt: timestamp('settled_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [unique('recruitment_results_recruitment_employee_uid').on(table.recruitmentId, table.employeeId)]
)

export {
	employees,
	employeeStatusEnum,
	recruitment,
	recruitmentMemberRoleEnum,
	recruitmentMembers,
	recruitmentResults,
	siteNotice
}
