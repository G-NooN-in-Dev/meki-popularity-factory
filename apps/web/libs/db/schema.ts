import { pgEnum, pgTable, serial, smallint, text, timestamp, varchar } from 'drizzle-orm/pg-core'

/** 사원 상태: 재직 / 휴직 / 퇴직 (서로 배타) */
const employeeStatusEnum = pgEnum('employee_status', ['active', 'absent', 'retired'])

/** 사원 */
const employees = pgTable('employees', {
	id: serial('id').primaryKey(),
	name: varchar('name', { length: 255 }).notNull(),
	star: smallint('star').notNull().default(0),
	/** 재직 | 휴직 | 퇴직 — 셋 중 하나만 */
	status: employeeStatusEnum('status').notNull().default('active'),
	/** 휴직/퇴직 사유 (재직이면 빈 문자열) */
	statusReason: varchar('status_reason', { length: 500 }).notNull().default(''),
	note: varchar('note', { length: 500 }).notNull().default('')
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

export { employees, employeeStatusEnum, siteNotice }
