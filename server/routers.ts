import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import {
  createOrganization,
  getOrganizationById,
  listOrganizations,
  createFacility,
  getFacilityById,
  listFacilitiesByOrganization,
  createLocation,
  getLocationById,
  listLocationsByFacility,
  createChainOfIdentity,
  getChainOfIdentityById,
  getChainOfIdentityByNumber,
  updateChainOfIdentityVerification,
  createMaterial,
  getMaterialById,
  getMaterialByBagId,
  listMaterialsByCoI,
  listAllMaterials,
  updateMaterialStatus,
  createCOCEvent,
  getCOCEventById,
  listEventsByMaterial,
  listAllEvents,
  updateCOCEvent,
  createCustodyTransfer,
  getCustodyTransferByEventId,
  createConditionLog,
  listConditionLogsByEvent,
  createTransportLog,
  listTransportLogsByEvent,
  getTransportLogByTrackingNumber,
  createQualityCheck,
  listQualityChecksByEvent,
  createExceptionRecord,
  listExceptionRecordsByEvent,
  updateExceptionRecord,
  createAttachment,
  getAttachmentById,
  listAttachmentsByEvent,
  createAuditRecord,
  listAuditRecordsByEntity,
  listAllAuditRecords,
  createCOIVerificationEvidence,
  listCOIVerificationEvidenceByCoI,
  getUserById,
} from "./db";
import { storagePut, storageGet } from "./storage";

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const OrganizationSchema = z.object({
  name: z.string().min(1),
  type: z.enum(["collection_site", "manufacturing", "treatment_center", "courier", "other"]),
  regulatoryId: z.string().optional(),
});

const FacilitySchema = z.object({
  organizationId: z.number(),
  name: z.string().min(1),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postalCode: z.string().optional(),
  country: z.string().optional(),
  gpsLatitude: z.string().optional(),
  gpsLongitude: z.string().optional(),
  facilityType: z.enum(["apheresis_center", "manufacturing_site", "treatment_center", "storage", "transport"]),
});

const LocationSchema = z.object({
  facilityId: z.number(),
  parentLocationId: z.number().optional(),
  name: z.string().min(1),
  type: z.enum(["department", "room", "storage", "transport", "other"]).optional(),
  gpsLatitude: z.string().optional(),
  gpsLongitude: z.string().optional(),
});

const ChainOfIdentitySchema = z.object({
  coiNumber: z.string().min(1),
  patientDonorCodedId: z.string().min(1),
  verificationMethod: z.enum(["barcode_scan", "rfid", "manual_dual_verification", "documentation_review", "other"]).optional(),
});

const MaterialSchema = z.object({
  coiId: z.number(),
  bagId: z.string().optional(),
  cassetteId: z.string().optional(),
  shipperId: z.string().optional(),
  vialId: z.string().optional(),
  batchLotId: z.string().optional(),
  containerId: z.string().optional(),
  labelId: z.string().optional(),
  materialType: z.enum(["apheresis", "intermediate", "final_product", "other"]),
  quantity: z.string().optional(),
  unit: z.string().optional(),
});

const COCEventSchema = z.object({
  materialId: z.number(),
  eventType: z.enum([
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
  ]),
  eventTimestamp: z.date(),
  locationId: z.number().optional(),
  description: z.string().optional(),
});

const CustodyTransferSchema = z.object({
  eventId: z.number(),
  fromOrganizationId: z.number().optional(),
  fromOrganizationName: z.string().optional(),
  fromPersonName: z.string().optional(),
  toOrganizationId: z.number().optional(),
  toOrganizationName: z.string().optional(),
  toPersonName: z.string().optional(),
  transferType: z.enum(["handoff", "receipt", "pickup", "delivery"]).optional(),
});

const ConditionLogSchema = z.object({
  eventId: z.number(),
  temperature: z.string().optional(),
  temperatureUnit: z.enum(["C", "F", "K"]).optional(),
  humidity: z.string().optional(),
  packagingIntegrity: z.enum(["intact", "damaged", "unknown"]).optional(),
  cryoshipper_id: z.string().optional(),
  shockIndicator: z.boolean().optional(),
});

const TransportLogSchema = z.object({
  eventId: z.number(),
  courierName: z.string().optional(),
  trackingNumber: z.string().optional(),
  routeCheckpoint: z.string().optional(),
});

const QualityCheckSchema = z.object({
  eventId: z.number(),
  gmpChecksPassed: z.boolean().optional(),
  inspector: z.string().optional(),
  qcType: z.enum(["receipt_inspection", "in_process", "release_testing", "bedside_verification"]).optional(),
});

const ExceptionRecordSchema = z.object({
  eventId: z.number(),
  exceptionCode: z.string().min(1),
  description: z.string().min(1),
  severity: z.enum(["low", "medium", "high", "critical"]),
  correctiveAction: z.string().optional(),
});

// ============================================================================
// AUDIT HELPER
// ============================================================================

async function logAuditRecord(
  entityType: string,
  entityId: number,
  action: "create" | "update" | "delete",
  userId: number,
  fieldName?: string,
  oldValue?: string,
  newValue?: string,
  reasonCode?: string,
  reasonText?: string
) {
  await createAuditRecord({
    entityType,
    entityId,
    action,
    fieldName,
    oldValue,
    newValue,
    changedById: userId,
    reasonCode,
    reasonText,
    systemSource: "manual",
    changedAt: new Date(),
  });
}

// ============================================================================
// ROUTER DEFINITIONS
// ============================================================================

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // ========================================================================
  // ORGANIZATION PROCEDURES
  // ========================================================================

  organization: router({
    create: protectedProcedure.input(OrganizationSchema).mutation(async ({ input, ctx }) => {
      const result = await createOrganization({
        name: input.name,
        type: input.type as any,
        regulatoryId: input.regulatoryId,
      });

      const orgId = (result as any)[0]?.insertId || 1;
      await logAuditRecord("Organization", orgId, "create", ctx.user.id);
      return { id: orgId, ...input };
    }),

    getById: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      return await getOrganizationById(input.id);
    }),

    list: protectedProcedure.query(async () => {
      return await listOrganizations();
    }),
  }),

  // ========================================================================
  // FACILITY PROCEDURES
  // ========================================================================

  facility: router({
    create: protectedProcedure.input(FacilitySchema).mutation(async ({ input, ctx }) => {
      const gpsLat = input.gpsLatitude ? parseFloat(input.gpsLatitude) : undefined;
      const gpsLon = input.gpsLongitude ? parseFloat(input.gpsLongitude) : undefined;

      const result = await createFacility({
        organizationId: input.organizationId,
        name: input.name,
        address: input.address,
        city: input.city,
        state: input.state,
        postalCode: input.postalCode,
        country: input.country,
        gpsLatitude: gpsLat ? gpsLat.toString() : undefined,
        gpsLongitude: gpsLon ? gpsLon.toString() : undefined,
        facilityType: input.facilityType as any,
      });

      const facilityId = (result as any)[0]?.insertId || 1;
      await logAuditRecord("Facility", facilityId, "create", ctx.user.id);
      return { id: facilityId, ...input };
    }),

    getById: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      return await getFacilityById(input.id);
    }),

    listByOrganization: protectedProcedure.input(z.object({ organizationId: z.number() })).query(async ({ input }) => {
      return await listFacilitiesByOrganization(input.organizationId);
    }),
  }),

  // ========================================================================
  // LOCATION PROCEDURES
  // ========================================================================

  location: router({
    create: protectedProcedure.input(LocationSchema).mutation(async ({ input, ctx }) => {
      const gpsLat = input.gpsLatitude ? parseFloat(input.gpsLatitude) : undefined;
      const gpsLon = input.gpsLongitude ? parseFloat(input.gpsLongitude) : undefined;

      const result = await createLocation({
        facilityId: input.facilityId,
        parentLocationId: input.parentLocationId,
        name: input.name,
        type: input.type as any,
        gpsLatitude: gpsLat ? gpsLat.toString() : undefined,
        gpsLongitude: gpsLon ? gpsLon.toString() : undefined,
      });

      const locationId = (result as any)[0]?.insertId || 1;
      await logAuditRecord("Location", locationId, "create", ctx.user.id);
      return { id: locationId, ...input };
    }),

    getById: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      return await getLocationById(input.id);
    }),

    listByFacility: protectedProcedure.input(z.object({ facilityId: z.number() })).query(async ({ input }) => {
      return await listLocationsByFacility(input.facilityId);
    }),
  }),

  // ========================================================================
  // CHAIN OF IDENTITY PROCEDURES
  // ========================================================================

  chainOfIdentity: router({
    create: protectedProcedure.input(ChainOfIdentitySchema).mutation(async ({ input, ctx }) => {
      const result = await createChainOfIdentity({
        coiNumber: input.coiNumber,
        patientDonorCodedId: input.patientDonorCodedId,
        verificationMethod: input.verificationMethod as any,
        verificationStatus: false,
      });

      const coiId = (result as any)[0]?.insertId || 1;
      await logAuditRecord("ChainOfIdentity", coiId, "create", ctx.user.id);
      return { id: coiId, ...input };
    }),

    getById: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      return await getChainOfIdentityById(input.id);
    }),

    getByNumber: protectedProcedure.input(z.object({ coiNumber: z.string() })).query(async ({ input }) => {
      return await getChainOfIdentityByNumber(input.coiNumber);
    }),

    verify: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          verificationStatus: z.boolean(),
          verificationMethod: z.string(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        await updateChainOfIdentityVerification(input.id, input.verificationStatus, input.verificationMethod, ctx.user.id);

        await logAuditRecord(
          "ChainOfIdentity",
          input.id,
          "update",
          ctx.user.id,
          "verificationStatus",
          "false",
          input.verificationStatus.toString()
        );

        return { success: true };
      }),
  }),

  // ========================================================================
  // MATERIAL PROCEDURES
  // ========================================================================

  material: router({
    create: protectedProcedure.input(MaterialSchema).mutation(async ({ input, ctx }) => {
      const result = await createMaterial({
        coiId: input.coiId,
        bagId: input.bagId,
        cassetteId: input.cassetteId,
        shipperId: input.shipperId,
        vialId: input.vialId,
        batchLotId: input.batchLotId,
        containerId: input.containerId,
        labelId: input.labelId,
        materialType: input.materialType as any,
        status: "collected",
        quantity: input.quantity,
        unit: input.unit,
      });

      const materialId = (result as any)[0]?.insertId || 1;
      await logAuditRecord("Material", materialId, "create", ctx.user.id);
      return { id: materialId, ...input };
    }),

    getById: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      return await getMaterialById(input.id);
    }),

    getByBagId: protectedProcedure.input(z.object({ bagId: z.string() })).query(async ({ input }) => {
      return await getMaterialByBagId(input.bagId);
    }),

    listByCoI: protectedProcedure.input(z.object({ coiId: z.number() })).query(async ({ input }) => {
      return await listMaterialsByCoI(input.coiId);
    }),

    list: protectedProcedure.input(z.object({ limit: z.number().default(100), offset: z.number().default(0) })).query(async ({ input }) => {
      return await listAllMaterials(input.limit, input.offset);
    }),

    updateStatus: protectedProcedure
      .input(z.object({ id: z.number(), status: z.string() }))
      .mutation(async ({ input, ctx }) => {
        const material = await getMaterialById(input.id);
        if (!material) throw new Error("Material not found");

        await updateMaterialStatus(input.id, input.status);
        await logAuditRecord("Material", input.id, "update", ctx.user.id, "status", material.status || "", input.status);

        return { success: true };
      }),
  }),

  // ========================================================================
  // COC EVENT PROCEDURES
  // ========================================================================

  cocEvent: router({
    create: protectedProcedure.input(COCEventSchema).mutation(async ({ input, ctx }) => {
      const result = await createCOCEvent({
        materialId: input.materialId,
        eventType: input.eventType as any,
        eventStatus: "completed",
        eventTimestamp: input.eventTimestamp,
        locationId: input.locationId,
        performedById: ctx.user.id,
        description: input.description,
        systemSource: "manual",
      });

      const eventId = (result as any)[0]?.insertId || 1;
      await logAuditRecord("COCEvent", eventId, "create", ctx.user.id);

      // Update material status based on event type
      const statusMap: Record<string, string> = {
        collection_occurred: "collected",
        product_shipped: "shipped",
        product_received: "received",
        product_inspected_accepted: "received",
        product_administered: "administered",
      };

      const newStatus = statusMap[input.eventType];
      if (newStatus) {
        await updateMaterialStatus(input.materialId, newStatus);
      }

      return { id: eventId, ...input };
    }),

    getById: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      return await getCOCEventById(input.id);
    }),

    listByMaterial: protectedProcedure.input(z.object({ materialId: z.number() })).query(async ({ input }) => {
      return await listEventsByMaterial(input.materialId);
    }),

    list: protectedProcedure.input(z.object({ limit: z.number().default(100), offset: z.number().default(0) })).query(async ({ input }) => {
      return await listAllEvents(input.limit, input.offset);
    }),

    update: protectedProcedure
      .input(z.object({ id: z.number(), eventStatus: z.string().optional(), description: z.string().optional(), reason: z.string().optional() }))
      .mutation(async ({ input, ctx }) => {
        const event = await getCOCEventById(input.id);
        if (!event) throw new Error("Event not found");

        const updates: any = {};
        if (input.eventStatus) updates.eventStatus = input.eventStatus;
        if (input.description !== undefined) updates.description = input.description;
        
        await updateCOCEvent(input.id, updates);
        await logAuditRecord("COCEvent", input.id, "update", ctx.user.id, "general", JSON.stringify(event), JSON.stringify(updates), input.reason);

        return { success: true };
      }),
  }),

  // ========================================================================
  // CUSTODY TRANSFER PROCEDURES
  // ========================================================================

  custodyTransfer: router({
    create: protectedProcedure.input(CustodyTransferSchema).mutation(async ({ input, ctx }) => {
      const result = await createCustodyTransfer({
        eventId: input.eventId,
        fromOrganizationId: input.fromOrganizationId,
        fromOrganizationName: input.fromOrganizationName,
        fromPersonName: input.fromPersonName,
        toOrganizationId: input.toOrganizationId,
        toOrganizationName: input.toOrganizationName,
        toPersonName: input.toPersonName,
        transferType: input.transferType as any,
        transferTimestamp: new Date(),
      });

      const transferId = (result as any)[0]?.insertId || 1;
      await logAuditRecord("CustodyTransfer", transferId, "create", ctx.user.id);
      return { id: transferId, ...input };
    }),

    getByEventId: protectedProcedure.input(z.object({ eventId: z.number() })).query(async ({ input }) => {
      return await getCustodyTransferByEventId(input.eventId);
    }),
  }),

  // ========================================================================
  // CONDITION LOG PROCEDURES
  // ========================================================================

  conditionLog: router({
    create: protectedProcedure.input(ConditionLogSchema).mutation(async ({ input, ctx }) => {
      const result = await createConditionLog({
        eventId: input.eventId,
        temperature: input.temperature ? input.temperature : undefined,
        temperatureUnit: input.temperatureUnit as any,
        humidity: input.humidity ? input.humidity : undefined,
        packagingIntegrity: input.packagingIntegrity as any,
        cryoshipper_id: input.cryoshipper_id,
        shockIndicator: input.shockIndicator,
        recordedAt: new Date(),
      });

      const conditionId = (result as any)[0]?.insertId || 1;
      await logAuditRecord("ConditionLog", conditionId, "create", ctx.user.id);
      return { id: conditionId, ...input };
    }),

    listByEvent: protectedProcedure.input(z.object({ eventId: z.number() })).query(async ({ input }) => {
      return await listConditionLogsByEvent(input.eventId);
    }),
  }),

  // ========================================================================
  // TRANSPORT LOG PROCEDURES
  // ========================================================================

  transportLog: router({
    create: protectedProcedure.input(TransportLogSchema).mutation(async ({ input, ctx }) => {
      const result = await createTransportLog({
        eventId: input.eventId,
        courierName: input.courierName,
        trackingNumber: input.trackingNumber,
        routeCheckpoint: input.routeCheckpoint,
        checkpointTimestamp: new Date(),
      });

      const transportId = (result as any)[0]?.insertId || 1;
      await logAuditRecord("TransportLog", transportId, "create", ctx.user.id);
      return { id: transportId, ...input };
    }),

    listByEvent: protectedProcedure.input(z.object({ eventId: z.number() })).query(async ({ input }) => {
      return await listTransportLogsByEvent(input.eventId);
    }),

    getByTrackingNumber: protectedProcedure.input(z.object({ trackingNumber: z.string() })).query(async ({ input }) => {
      return await getTransportLogByTrackingNumber(input.trackingNumber);
    }),
  }),

  // ========================================================================
  // QUALITY CHECK PROCEDURES
  // ========================================================================

  qualityCheck: router({
    create: protectedProcedure.input(QualityCheckSchema).mutation(async ({ input, ctx }) => {
      const result = await createQualityCheck({
        eventId: input.eventId,
        gmpChecksPassed: input.gmpChecksPassed,
        inspector: input.inspector,
        qcTimestamp: new Date(),
        qcType: input.qcType as any,
      });

      const qcId = (result as any)[0]?.insertId || 1;
      await logAuditRecord("QualityCheck", qcId, "create", ctx.user.id);
      return { id: qcId, ...input };
    }),

    listByEvent: protectedProcedure.input(z.object({ eventId: z.number() })).query(async ({ input }) => {
      return await listQualityChecksByEvent(input.eventId);
    }),
  }),

  // ========================================================================
  // EXCEPTION RECORD PROCEDURES
  // ========================================================================

  exceptionRecord: router({
    create: protectedProcedure.input(ExceptionRecordSchema).mutation(async ({ input, ctx }) => {
      const result = await createExceptionRecord({
        eventId: input.eventId,
        exceptionCode: input.exceptionCode,
        description: input.description,
        severity: input.severity as any,
        correctiveAction: input.correctiveAction,
        resolved: false,
      });

      const exceptionId = (result as any)[0]?.insertId || 1;
      await logAuditRecord("ExceptionRecord", exceptionId, "create", ctx.user.id);
      return { id: exceptionId, ...input };
    }),

    listByEvent: protectedProcedure.input(z.object({ eventId: z.number() })).query(async ({ input }) => {
      return await listExceptionRecordsByEvent(input.eventId);
    }),

    resolve: protectedProcedure
      .input(z.object({ id: z.number(), correctiveAction: z.string() }))
      .mutation(async ({ input, ctx }) => {
        await updateExceptionRecord(input.id, {
          resolved: true,
          resolvedAt: new Date(),
          correctiveAction: input.correctiveAction,
        });

        await logAuditRecord("ExceptionRecord", input.id, "update", ctx.user.id, "resolved", "false", "true");
        return { success: true };
      }),
  }),

  // ========================================================================
  // ATTACHMENT PROCEDURES
  // ========================================================================

  attachment: router({
    create: protectedProcedure
      .input(
        z.object({
          eventId: z.number(),
          fileName: z.string(),
          fileType: z.enum(["pdf", "jpg", "png", "xls", "csv", "docx", "other"]),
          fileContent: z.string(), // base64 encoded
          mimeType: z.string(),
          description: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        // Upload to S3
        const buffer = Buffer.from(input.fileContent, "base64");
        const fileKey = `attachments/${input.eventId}/${Date.now()}-${input.fileName}`;
        const { url } = await storagePut(fileKey, buffer, input.mimeType);

        const result = await createAttachment({
          eventId: input.eventId,
          fileName: input.fileName,
          filePath: fileKey,
          fileType: input.fileType as any,
          fileSize: buffer.length,
          mimeType: input.mimeType,
          uploadedById: ctx.user.id,
          description: input.description,
          version: 1,
        });

        const attachmentId = (result as any)[0]?.insertId || 1;
        await logAuditRecord("Attachment", attachmentId, "create", ctx.user.id);
        return { id: attachmentId, url, ...input };
      }),

    getById: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      return await getAttachmentById(input.id);
    }),

    listByEvent: protectedProcedure.input(z.object({ eventId: z.number() })).query(async ({ input }) => {
      return await listAttachmentsByEvent(input.eventId);
    }),

    getUrl: protectedProcedure.input(z.object({ attachmentId: z.number() })).query(async ({ input }) => {
      const attachment = await getAttachmentById(input.attachmentId);
      if (!attachment) throw new Error("Attachment not found");

      const { url } = await storageGet(attachment.filePath);
      return { url };
    }),
  }),

  // ========================================================================
  // AUDIT TRAIL PROCEDURES
  // ========================================================================

  audit: router({
    listByEntity: protectedProcedure
      .input(z.object({ entityType: z.string(), entityId: z.number() }))
      .query(async ({ input }) => {
        return await listAuditRecordsByEntity(input.entityType, input.entityId);
      }),

    list: protectedProcedure.input(z.object({ limit: z.number().default(100), offset: z.number().default(0) })).query(async ({ input }) => {
      return await listAllAuditRecords(input.limit, input.offset);
    }),
  }),

  // ========================================================================
  // COI VERIFICATION EVIDENCE PROCEDURES
  // ========================================================================

  coiVerificationEvidence: router({
    create: protectedProcedure
      .input(
        z.object({
          coiId: z.number(),
          eventId: z.number().optional(),
          verificationMethod: z.string(),
          verificationStatus: z.boolean(),
          notes: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const result = await createCOIVerificationEvidence({
          coiId: input.coiId,
          eventId: input.eventId,
          verificationMethod: input.verificationMethod as any,
          verificationStatus: input.verificationStatus,
          verifierId: ctx.user.id,
          verificationTimestamp: new Date(),
          notes: input.notes,
        });

        const evidenceId = (result as any)[0]?.insertId || 1;
        await logAuditRecord("COIVerificationEvidence", evidenceId, "create", ctx.user.id);
        return { id: evidenceId, ...input };
      }),

    listByCoI: protectedProcedure.input(z.object({ coiId: z.number() })).query(async ({ input }) => {
      return await listCOIVerificationEvidenceByCoI(input.coiId);
    }),
  }),
});

export type AppRouter = typeof appRouter;
