import {
  boolean,
  date,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/** 用印申請單 */
export const sealApplications = pgTable("seal_applications", {
  id: serial("id").primaryKey(),
  applicantName: text("applicant_name").notNull(),
  department: text("department").notNull(),
  sealType: text("seal_type").notNull(),
  reason: text("reason").notNull(),
  status: text("status").notNull().default("審批中"),
  appliedAt: timestamp("applied_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
});

/** 審批狀態機紀錄 */
export const approvalLogs = pgTable("approval_logs", {
  id: serial("id").primaryKey(),
  applicationId: integer("application_id")
    .notNull()
    .references(() => sealApplications.id, { onDelete: "cascade" }),
  node: text("node").notNull(),
  action: text("action").notNull(),
  actor: text("actor").notNull(),
  comment: text("comment"),
  occurredAt: timestamp("occurred_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
});

/** 行政待辦清單 */
export const adminTodos = pgTable("admin_todos", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  done: boolean("done").notNull().default(false),
  dueDate: date("due_date", { mode: "string" }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
});
