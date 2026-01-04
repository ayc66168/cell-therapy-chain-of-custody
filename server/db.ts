import {
  eq,
  and,
  gte,
  lte,
  like,
  desc,
  asc,
  inArray,
} from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  materials,
  cocEvents,
  chainOfIdentities,
  custodyTransfers,
  conditionLogs,
  transportLogs,
  qualityChecks,
  exceptionRecords,
  attachments,
  auditRecords,
  facilities,
  locations,
  organizations,
  coiVerificationEvidence,
  InsertMaterial,
  InsertCOCEvent,
  InsertChainOfIdentity,
  InsertCustodyTransfer,
  InsertConditionLog,
  InsertTransportLog,
  InsertQualityCheck,
  InsertExceptionRecord,
  InsertAttachment,
  InsertAuditRecord,
  InsertFacility,
  InsertLocation,
  InsertOrganization,
  InsertCOIVerificationEvidence,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ============================================================================
// USER QUERIES
// ============================================================================

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db
    .select()
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============================================================================
// ORGANIZATION & FACILITY QUERIES
// ============================================================================

export async function createOrganization(org: InsertOrganization) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(organizations).values(org);
  return result;
}

export async function getOrganizationById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(organizations)
    .where(eq(organizations.id, id))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function listOrganizations() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(organizations);
}

export async function createFacility(facility: InsertFacility) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(facilities).values(facility);
  return result;
}

export async function getFacilityById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(facilities)
    .where(eq(facilities.id, id))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function listFacilitiesByOrganization(organizationId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(facilities)
    .where(eq(facilities.organizationId, organizationId));
}

// ============================================================================
// LOCATION QUERIES
// ============================================================================

export async function createLocation(location: InsertLocation) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(locations).values(location);
  return result;
}

export async function getLocationById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(locations)
    .where(eq(locations.id, id))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function listLocationsByFacility(facilityId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(locations)
    .where(eq(locations.facilityId, facilityId));
}

// ============================================================================
// CHAIN OF IDENTITY QUERIES
// ============================================================================

export async function createChainOfIdentity(coi: InsertChainOfIdentity) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(chainOfIdentities).values(coi);
  return result;
}

export async function getChainOfIdentityById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(chainOfIdentities)
    .where(eq(chainOfIdentities.id, id))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getChainOfIdentityByNumber(coiNumber: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(chainOfIdentities)
    .where(eq(chainOfIdentities.coiNumber, coiNumber))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateChainOfIdentityVerification(
  id: number,
  verificationStatus: boolean,
  verificationMethod: string,
  verifierId: number
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db
    .update(chainOfIdentities)
    .set({
      verificationStatus,
      verificationMethod: verificationMethod as any,
      verifierId,
      verificationTimestamp: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(chainOfIdentities.id, id));
}

// ============================================================================
// MATERIAL QUERIES
// ============================================================================

export async function createMaterial(material: InsertMaterial) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(materials).values(material);
  return result;
}

export async function getMaterialById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(materials)
    .where(eq(materials.id, id))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getMaterialByBagId(bagId: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(materials)
    .where(eq(materials.bagId, bagId))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function listMaterialsByCoI(coiId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(materials)
    .where(eq(materials.coiId, coiId))
    .orderBy(desc(materials.createdAt));
}

export async function listAllMaterials(limit = 100, offset = 0) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(materials)
    .orderBy(desc(materials.createdAt))
    .limit(limit)
    .offset(offset);
}

export async function updateMaterialStatus(id: number, status: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db
    .update(materials)
    .set({ status: status as any, updatedAt: new Date() })
    .where(eq(materials.id, id));
}

// ============================================================================
// COC EVENT QUERIES
// ============================================================================

export async function createCOCEvent(event: InsertCOCEvent) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(cocEvents).values(event);
  return result;
}

export async function getCOCEventById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(cocEvents)
    .where(eq(cocEvents.id, id))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function listEventsByMaterial(materialId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(cocEvents)
    .where(eq(cocEvents.materialId, materialId))
    .orderBy(asc(cocEvents.eventTimestamp));
}

export async function listAllEvents(limit = 100, offset = 0) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(cocEvents)
    .orderBy(desc(cocEvents.eventTimestamp))
    .limit(limit)
    .offset(offset);
}

export async function updateCOCEvent(id: number, updates: Partial<InsertCOCEvent>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db
    .update(cocEvents)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(cocEvents.id, id));
}

// ============================================================================
// CUSTODY TRANSFER QUERIES
// ============================================================================

export async function createCustodyTransfer(transfer: InsertCustodyTransfer) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(custodyTransfers).values(transfer);
  return result;
}

export async function getCustodyTransferByEventId(eventId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(custodyTransfers)
    .where(eq(custodyTransfers.eventId, eventId))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============================================================================
// CONDITION LOG QUERIES
// ============================================================================

export async function createConditionLog(log: InsertConditionLog) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(conditionLogs).values(log);
  return result;
}

export async function listConditionLogsByEvent(eventId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(conditionLogs)
    .where(eq(conditionLogs.eventId, eventId))
    .orderBy(desc(conditionLogs.recordedAt));
}

// ============================================================================
// TRANSPORT LOG QUERIES
// ============================================================================

export async function createTransportLog(log: InsertTransportLog) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(transportLogs).values(log);
  return result;
}

export async function listTransportLogsByEvent(eventId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(transportLogs)
    .where(eq(transportLogs.eventId, eventId));
}

export async function getTransportLogByTrackingNumber(trackingNumber: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(transportLogs)
    .where(eq(transportLogs.trackingNumber, trackingNumber))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============================================================================
// QUALITY CHECK QUERIES
// ============================================================================

export async function createQualityCheck(check: InsertQualityCheck) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(qualityChecks).values(check);
  return result;
}

export async function listQualityChecksByEvent(eventId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(qualityChecks)
    .where(eq(qualityChecks.eventId, eventId));
}

// ============================================================================
// EXCEPTION RECORD QUERIES
// ============================================================================

export async function createExceptionRecord(exception: InsertExceptionRecord) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(exceptionRecords).values(exception);
  return result;
}

export async function listExceptionRecordsByEvent(eventId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(exceptionRecords)
    .where(eq(exceptionRecords.eventId, eventId));
}

export async function updateExceptionRecord(id: number, updates: Partial<InsertExceptionRecord>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db
    .update(exceptionRecords)
    .set(updates)
    .where(eq(exceptionRecords.id, id));
}

// ============================================================================
// ATTACHMENT QUERIES
// ============================================================================

export async function createAttachment(attachment: InsertAttachment) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(attachments).values(attachment);
  return result;
}

export async function getAttachmentById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(attachments)
    .where(eq(attachments.id, id))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function listAttachmentsByEvent(eventId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(attachments)
    .where(eq(attachments.eventId, eventId))
    .orderBy(desc(attachments.uploadedAt));
}

// ============================================================================
// AUDIT RECORD QUERIES
// ============================================================================

export async function createAuditRecord(audit: InsertAuditRecord) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(auditRecords).values(audit);
  return result;
}

export async function listAuditRecordsByEntity(entityType: string, entityId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(auditRecords)
    .where(and(eq(auditRecords.entityType, entityType), eq(auditRecords.entityId, entityId)))
    .orderBy(desc(auditRecords.changedAt));
}

export async function listAllAuditRecords(limit = 100, offset = 0) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(auditRecords)
    .orderBy(desc(auditRecords.changedAt))
    .limit(limit)
    .offset(offset);
}

// ============================================================================
// COI VERIFICATION EVIDENCE QUERIES
// ============================================================================

export async function createCOIVerificationEvidence(evidence: InsertCOIVerificationEvidence) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(coiVerificationEvidence).values(evidence);
  return result;
}

export async function listCOIVerificationEvidenceByCoI(coiId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(coiVerificationEvidence)
    .where(eq(coiVerificationEvidence.coiId, coiId))
    .orderBy(desc(coiVerificationEvidence.verificationTimestamp));
}
