import { boolean, integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const admins = pgTable('admins', {
  id: text('id').primaryKey(),
  uid: text('uid').unique(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  role: text('role').notNull(),
  gateAssignment: text('gate_assignment').notNull(),
  googleEnabled: boolean('google_enabled').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  lastLoginAt: timestamp('last_login_at'),
});

export const buildings = pgTable('buildings', {
  id: text('id').primaryKey(),
  code: text('code').notNull(),
  name: text('name').notNull(),
  gateName: text('gate_name').notNull(),
  accessTier: text('access_tier').notNull(),
  active: boolean('active').notNull().default(true),
});

export const visitors = pgTable('visitors', {
  id: text('id').primaryKey(),
  passCode: text('pass_code').notNull().unique(),
  fullName: text('full_name').notNull(),
  organization: text('organization').notNull().default(''),
  email: text('email').notNull().default(''),
  phone: text('phone').notNull().default(''),
  idType: text('id_type').notNull().default('Driver License'),
  idLast4: text('id_last4').notNull().default(''),
  purpose: text('purpose').notNull(),
  hostName: text('host_name').notNull(),
  hostDepartment: text('host_department').notNull(),
  hostEmail: text('host_email').notNull().default(''),
  buildingId: text('building_id').notNull().default(''),
  buildingNameFallback: text('building_name_fallback').notNull().default(''),
  roomOrArea: text('room_or_area').notNull().default(''),
  gateName: text('gate_name').notNull().default('Main Entrance'),
  scheduledDate: text('scheduled_date').notNull(),
  scheduledStartTime: text('scheduled_start_time').notNull(),
  expectedDurationHours: integer('expected_duration_hours').notNull().default(2),
  escortRequired: boolean('escort_required').notNull().default(false),
  vehiclePlate: text('vehicle_plate').notNull().default(''),
  notes: text('notes').notNull().default(''),
  status: text('status').notNull(),
  checkInAt: text('check_in_at'),
  checkOutAt: text('check_out_at'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  approvalNotes: text('approval_notes').notNull().default(''),
  submittedByEmail: text('submitted_by_email').notNull().default(''),
  submittedByUid: text('submitted_by_uid').notNull().default(''),
});

export const watchlist = pgTable('watchlist', {
  id: text('id').primaryKey(),
  fullName: text('full_name').notNull(),
  organization: text('organization').notNull().default(''),
  reason: text('reason').notNull(),
  addedAt: text('added_at').notNull(),
  addedBy: text('added_by').notNull(),
});

export const auditLog = pgTable('audit_log', {
  id: text('id').primaryKey(),
  timestamp: text('timestamp').notNull(),
  actor: text('actor').notNull(),
  action: text('action').notNull(),
  visitorId: text('visitor_id').notNull().default(''),
  visitorName: text('visitor_name').notNull(),
  details: text('details').notNull(),
});

export const appSettings = pgTable('app_settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});
