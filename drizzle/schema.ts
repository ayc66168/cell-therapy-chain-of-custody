import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  decimal,
  boolean,
  json,
  uniqueIndex,
  index,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  organizationId: int("organizationId"),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Organization table for multi-tenant support
 */
export const organizations = mysqlTable("organizations", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  type: mysqlEnum("type", ["collection_site", "manufacturing", "treatment_center", "courier", "other"]).notNull(),
  regulatoryId: varchar("regulatoryId", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Organization = typeof organizations.$inferSelect;
export type InsertOrganization = typeof organizations.$inferInsert;

/**
 * Facility table for location management
 */
export const facilities = mysqlTable("facilities", {
  id: int("id").autoincrement().primaryKey(),
  organizationId: int("organizationId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  address: text("address"),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 100 }),
  postalCode: varchar("postalCode", { length: 20 }),
  country: varchar("country", { length: 100 }),
  gpsLatitude: decimal("gpsLatitude", { precision: 10, scale: 8 }),
  gpsLongitude: decimal("gpsLongitude", { precision: 11, scale: 8 }),
  facilityType: mysqlEnum("facilityType", ["apheresis_center", "manufacturing_site", "treatment_center", "storage", "transport"]).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Facility = typeof facilities.$inferSelect;
export type InsertFacility = typeof facilities.$inferInsert;

/**
 * Location table for hierarchical location tracking
 */
export const locations = mysqlTable("locations", {
  id: int("id").autoincrement().primaryKey(),
  facilityId: int("facilityId").notNull(),
  parentLocationId: int("parentLocationId"),
  name: varchar("name", { length: 255 }).notNull(),
  type: mysqlEnum("type", ["department", "room", "storage", "transport", "other"]),
  gpsLatitude: decimal("gpsLatitude", { precision: 10, scale: 8 }),
  gpsLongitude: decimal("gpsLongitude", { precision: 11, scale: 8 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Location = typeof locations.$inferSelect;
export type InsertLocation = typeof locations.$inferInsert;

/**
 * Chain of Identity (COI) table
 */
export const chainOfIdentities = mysqlTable("chainOfIdentities", {
  id: int("id").autoincrement().primaryKey(),
  coiNumber: varchar("coiNumber", { length: 255 }).notNull().unique(),
  patientDonorCodedId: varchar("patientDonorCodedId", { length: 255 }).notNull(),
  verificationStatus: boolean("verificationStatus").default(false),
  verificationMethod: mysqlEnum("verificationMethod", ["barcode_scan", "rfid", "manual_dual_verification", "documentation_review", "other"]),
  verifierId: int("verifierId"),
  verificationTimestamp: timestamp("verificationTimestamp"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  coiNumberIdx: index("coiNumber_idx").on(table.coiNumber),
  patientIdIdx: index("patientDonorCodedId_idx").on(table.patientDonorCodedId),
}));

export type ChainOfIdentity = typeof chainOfIdentities.$inferSelect;
export type InsertChainOfIdentity = typeof chainOfIdentities.$inferInsert;

/**
 * Material table for product tracking
 */
export const materials = mysqlTable("materials", {
  id: int("id").autoincrement().primaryKey(),
  coiId: int("coiId").notNull(),
  bagId: varchar("bagId", { length: 255 }),
  cassetteId: varchar("cassetteId", { length: 255 }),
  shipperId: varchar("shipperId", { length: 255 }),
  vialId: varchar("vialId", { length: 255 }),
  batchLotId: varchar("batchLotId", { length: 255 }),
  containerId: varchar("containerId", { length: 255 }),
  labelId: varchar("labelId", { length: 255 }),
  materialType: mysqlEnum("materialType", ["apheresis", "intermediate", "final_product", "other"]).notNull(),
  status: mysqlEnum("status", ["collected", "in_transit", "received", "processing", "stored", "shipped", "delivered", "administered", "discarded"]).default("collected").notNull(),
  quantity: varchar("quantity", { length: 100 }),
  unit: varchar("unit", { length: 50 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  bagIdIdx: index("bagId_idx").on(table.bagId),
  coiIdIdx: index("coiId_idx").on(table.coiId),
  statusIdx: index("status_idx").on(table.status),
}));

export type Material = typeof materials.$inferSelect;
export type InsertMaterial = typeof materials.$inferInsert;

/**
 * COC Event table - core event tracking
 */
export const cocEvents = mysqlTable("cocEvents", {
  id: int("id").autoincrement().primaryKey(),
  materialId: int("materialId").notNull(),
  eventType: mysqlEnum("eventType", [
    "collection_occurred",
    "chain_of_identity_verified",
    "product_shipped",
    "product_received",
    "product_inspected_accepted",
    "product_quarantined_released",
    "product_administered",
    "external_event",
    "evidence_only_event",
    "custody_gap",
    "unknown_custody_period",
  ]).notNull(),
  eventStatus: mysqlEnum("eventStatus", ["completed", "failed", "exception", "pending"]).default("completed").notNull(),
  eventTimestamp: timestamp("eventTimestamp").notNull(),
  locationId: int("locationId"),
  performedById: int("performedById"),
  description: text("description"),
  systemSource: mysqlEnum("systemSource", ["manual", "automated", "api"]).default("manual").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  materialIdIdx: index("materialId_idx").on(table.materialId),
  eventTypeIdx: index("eventType_idx").on(table.eventType),
  eventTimestampIdx: index("eventTimestamp_idx").on(table.eventTimestamp),
  statusIdx: index("eventStatus_idx").on(table.eventStatus),
}));

export type COCEvent = typeof cocEvents.$inferSelect;
export type InsertCOCEvent = typeof cocEvents.$inferInsert;

/**
 * Custody Transfer table
 */
export const custodyTransfers = mysqlTable("custodyTransfers", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("eventId").notNull().unique(),
  fromOrganizationId: int("fromOrganizationId"),
  fromOrganizationName: varchar("fromOrganizationName", { length: 255 }),
  fromPersonId: int("fromPersonId"),
  fromPersonName: varchar("fromPersonName", { length: 255 }),
  toOrganizationId: int("toOrganizationId"),
  toOrganizationName: varchar("toOrganizationName", { length: 255 }),
  toPersonId: int("toPersonId"),
  toPersonName: varchar("toPersonName", { length: 255 }),
  digitalSignatureFrom: text("digitalSignatureFrom"),
  digitalSignatureTo: text("digitalSignatureTo"),
  transferTimestamp: timestamp("transferTimestamp"),
  transferType: mysqlEnum("transferType", ["handoff", "receipt", "pickup", "delivery"]),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type CustodyTransfer = typeof custodyTransfers.$inferSelect;
export type InsertCustodyTransfer = typeof custodyTransfers.$inferInsert;

/**
 * Condition Log table
 */
export const conditionLogs = mysqlTable("conditionLogs", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("eventId").notNull(),
  temperature: decimal("temperature", { precision: 8, scale: 2 }),
  temperatureUnit: mysqlEnum("temperatureUnit", ["C", "F", "K"]),
  humidity: decimal("humidity", { precision: 5, scale: 2 }),
  packagingIntegrity: mysqlEnum("packagingIntegrity", ["intact", "damaged", "unknown"]),
  cryoshipper_id: varchar("cryoshipper_id", { length: 255 }),
  shockIndicator: boolean("shockIndicator"),
  recordedAt: timestamp("recordedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  eventIdIdx: index("eventId_idx").on(table.eventId),
}));

export type ConditionLog = typeof conditionLogs.$inferSelect;
export type InsertConditionLog = typeof conditionLogs.$inferInsert;

/**
 * Transport Log table
 */
export const transportLogs = mysqlTable("transportLogs", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("eventId").notNull(),
  courierId: int("courierId"),
  courierName: varchar("courierName", { length: 255 }),
  trackingNumber: varchar("trackingNumber", { length: 255 }),
  routeCheckpoint: varchar("routeCheckpoint", { length: 255 }),
  checkpointTimestamp: timestamp("checkpointTimestamp"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  eventIdIdx: index("eventId_idx").on(table.eventId),
  trackingIdx: index("trackingNumber_idx").on(table.trackingNumber),
}));

export type TransportLog = typeof transportLogs.$inferSelect;
export type InsertTransportLog = typeof transportLogs.$inferInsert;

/**
 * Quality Check table
 */
export const qualityChecks = mysqlTable("qualityChecks", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("eventId").notNull(),
  gmpChecksPassed: boolean("gmpChecksPassed"),
  inspector: varchar("inspector", { length: 255 }),
  qcTimestamp: timestamp("qcTimestamp"),
  qcType: mysqlEnum("qcType", ["receipt_inspection", "in_process", "release_testing", "bedside_verification"]),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  eventIdIdx: index("eventId_idx").on(table.eventId),
}));

export type QualityCheck = typeof qualityChecks.$inferSelect;
export type InsertQualityCheck = typeof qualityChecks.$inferInsert;

/**
 * Exception Record table
 */
export const exceptionRecords = mysqlTable("exceptionRecords", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("eventId").notNull(),
  exceptionCode: varchar("exceptionCode", { length: 50 }).notNull(),
  description: text("description").notNull(),
  severity: mysqlEnum("severity", ["low", "medium", "high", "critical"]).notNull(),
  correctiveAction: text("correctiveAction"),
  resolved: boolean("resolved").default(false),
  resolvedAt: timestamp("resolvedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  eventIdIdx: index("eventId_idx").on(table.eventId),
  codeIdx: index("exceptionCode_idx").on(table.exceptionCode),
}));

export type ExceptionRecord = typeof exceptionRecords.$inferSelect;
export type InsertExceptionRecord = typeof exceptionRecords.$inferInsert;

/**
 * Attachment table
 */
export const attachments = mysqlTable("attachments", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("eventId").notNull(),
  fileName: varchar("fileName", { length: 255 }).notNull(),
  filePath: varchar("filePath", { length: 512 }).notNull(),
  fileType: mysqlEnum("fileType", ["pdf", "jpg", "png", "xls", "csv", "docx", "other"]).notNull(),
  fileSize: int("fileSize"),
  mimeType: varchar("mimeType", { length: 100 }),
  uploadedById: int("uploadedById").notNull(),
  uploadedAt: timestamp("uploadedAt").defaultNow().notNull(),
  description: text("description"),
  version: int("version").default(1),
}, (table) => ({
  eventIdIdx: index("eventId_idx").on(table.eventId),
}));

export type Attachment = typeof attachments.$inferSelect;
export type InsertAttachment = typeof attachments.$inferInsert;

/**
 * Audit Record table - immutable audit trail
 */
export const auditRecords = mysqlTable("auditRecords", {
  id: int("id").autoincrement().primaryKey(),
  entityType: varchar("entityType", { length: 50 }).notNull(),
  entityId: int("entityId").notNull(),
  action: mysqlEnum("action", ["create", "update", "delete"]).notNull(),
  fieldName: varchar("fieldName", { length: 100 }),
  oldValue: text("oldValue"),
  newValue: text("newValue"),
  changedById: int("changedById").notNull(),
  changedAt: timestamp("changedAt").defaultNow().notNull(),
  reasonCode: varchar("reasonCode", { length: 50 }),
  reasonText: text("reasonText"),
  systemSource: varchar("systemSource", { length: 50 }).default("manual"),
  ipAddress: varchar("ipAddress", { length: 45 }),
  userAgent: text("userAgent"),
}, (table) => ({
  entityIdx: index("entity_idx").on(table.entityType, table.entityId),
  changedAtIdx: index("changedAt_idx").on(table.changedAt),
  changedByIdx: index("changedBy_idx").on(table.changedById),
}));

export type AuditRecord = typeof auditRecords.$inferSelect;
export type InsertAuditRecord = typeof auditRecords.$inferInsert;

/**
 * Role table
 */
export const roles = mysqlTable("roles", {
  id: int("id").autoincrement().primaryKey(),
  roleName: varchar("roleName", { length: 100 }).notNull().unique(),
  description: text("description"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Role = typeof roles.$inferSelect;
export type InsertRole = typeof roles.$inferInsert;

/**
 * Permission table
 */
export const permissions = mysqlTable("permissions", {
  id: int("id").autoincrement().primaryKey(),
  permissionName: varchar("permissionName", { length: 100 }).notNull().unique(),
  resource: varchar("resource", { length: 50 }).notNull(),
  action: varchar("action", { length: 50 }).notNull(),
  description: text("description"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Permission = typeof permissions.$inferSelect;
export type InsertPermission = typeof permissions.$inferInsert;

/**
 * User Role Assignment table
 */
export const userRoleAssignments = mysqlTable("userRoleAssignments", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  roleId: int("roleId").notNull(),
  assignedAt: timestamp("assignedAt").defaultNow().notNull(),
  assignedById: int("assignedById"),
}, (table) => ({
  userRoleIdx: uniqueIndex("userRole_idx").on(table.userId, table.roleId),
}));

export type UserRoleAssignment = typeof userRoleAssignments.$inferSelect;
export type InsertUserRoleAssignment = typeof userRoleAssignments.$inferInsert;

/**
 * Role Permission Assignment table
 */
export const rolePermissionAssignments = mysqlTable("rolePermissionAssignments", {
  id: int("id").autoincrement().primaryKey(),
  roleId: int("roleId").notNull(),
  permissionId: int("permissionId").notNull(),
  assignedAt: timestamp("assignedAt").defaultNow().notNull(),
}, (table) => ({
  rolePermissionIdx: uniqueIndex("rolePermission_idx").on(table.roleId, table.permissionId),
}));

export type RolePermissionAssignment = typeof rolePermissionAssignments.$inferSelect;
export type InsertRolePermissionAssignment = typeof rolePermissionAssignments.$inferInsert;

/**
 * COI Verification Evidence table
 */
export const coiVerificationEvidence = mysqlTable("coiVerificationEvidence", {
  id: int("id").autoincrement().primaryKey(),
  coiId: int("coiId").notNull(),
  eventId: int("eventId"),
  verificationMethod: mysqlEnum("verificationMethod", ["barcode_scan", "rfid", "manual_dual_verification", "documentation_review", "other"]).notNull(),
  verificationStatus: boolean("verificationStatus").notNull(),
  verifierId: int("verifierId").notNull(),
  verificationTimestamp: timestamp("verificationTimestamp").notNull(),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  coiIdIdx: index("coiId_idx").on(table.coiId),
  eventIdIdx: index("eventId_idx").on(table.eventId),
}));

export type COIVerificationEvidence = typeof coiVerificationEvidence.$inferSelect;
export type InsertCOIVerificationEvidence = typeof coiVerificationEvidence.$inferInsert;
