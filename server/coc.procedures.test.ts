import { describe, it, expect, beforeEach, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user",
    email: "test@example.com",
    name: "Test User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };

  return { ctx };
}

describe("COC Core Procedures", () => {
  describe("Organization Management", () => {
    it("should create an organization", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.organization.create({
        name: "Test Collection Center",
        organizationType: "collection_site" as any,
        contactEmail: "contact@test.com",
        contactPhone: "+1234567890",
      });

      expect(result).toBeDefined();
      expect(result.id).toBeGreaterThan(0);
      expect(result.name).toBe("Test Collection Center");
    });

    it("should list organizations", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.organization.list({ limit: 10, offset: 0 });

      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe("Facility Management", () => {
    it("should create a facility", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.facility.create({
        organizationId: 1,
        facilityName: "Manufacturing Lab A",
        facilityType: "manufacturing" as any,
        address: "123 Main St",
        city: "Boston",
        state: "MA",
        zipCode: "02101",
        country: "USA",
      });

      expect(result).toBeDefined();
      expect(result.id).toBeGreaterThan(0);
      expect(result.facilityName).toBe("Manufacturing Lab A");
    });
  });

  describe("Material Management", () => {
    it("should create a material", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.material.create({
        materialType: "final_product",
        bagId: "BAG-001-2024",
        cassette_id: "CASS-001",
        batchLotId: "BATCH-2024-001",
        quantity: "1000000",
        unit: "cells",
        donorId: "DONOR-001",
        collectionDate: new Date(),
        coiId: 1,
      });

      expect(result).toBeDefined();
      expect(result.id).toBeGreaterThan(0);
      expect(result.status).toBe("registered");
      expect(result.bagId).toBe("BAG-001-2024");
    });

    it("should list materials", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.material.list({ limit: 10, offset: 0 });

      expect(Array.isArray(result)).toBe(true);
    });

    it("should retrieve material by ID", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      // Create a material first
      const created = await caller.material.create({
        materialType: "intermediate",
        bagId: "BAG-002-2024",
        cassette_id: "CASS-002",
        batchLotId: "BATCH-2024-002",
        quantity: "500000",
        unit: "cells",
        donorId: "DONOR-002",
        collectionDate: new Date(),
        coiId: 1,
      });

      // Retrieve it
      const retrieved = await caller.material.getById({ id: created.id });

      expect(retrieved).toBeDefined();
      expect(retrieved?.id).toBe(created.id);
      expect(retrieved?.bagId).toBe("BAG-002-2024");
    });
  });

  describe("COC Event Management", () => {
    it("should create a collection event", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      // Create material first
      const material = await caller.material.create({
        materialType: "apheresis",
        bagId: "BAG-003-2024",
        cassette_id: "CASS-003",
        batchLotId: "BATCH-2024-003",
        quantity: "2000000",
        unit: "cells",
        donorId: "DONOR-003",
        collectionDate: new Date(),
        coiId: 1,
      });

      // Create event
      const result = await caller.cocEvent.create({
        materialId: material.id,
        eventType: "collection_occurred",
        eventStatus: "completed",
        eventTimestamp: new Date(),
        locationId: 1,
        description: "Patient cells collected via apheresis",
      });

      expect(result).toBeDefined();
      expect(result.id).toBeGreaterThan(0);
      expect(result.eventType).toBe("collection_occurred");
    });

    it("should list events", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.cocEvent.list({ limit: 10, offset: 0 });

      expect(Array.isArray(result)).toBe(true);
    });

    it("should retrieve event by ID", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      // Create material and event
      const material = await caller.material.create({
        materialType: "final_product",
        bagId: "BAG-004-2024",
        cassette_id: "CASS-004",
        batchLotId: "BATCH-2024-004",
        quantity: "1500000",
        unit: "cells",
        donorId: "DONOR-004",
        collectionDate: new Date(),
        coiId: 1,
      });

      const event = await caller.cocEvent.create({
        materialId: material.id,
        eventType: "collection_occurred",
        eventStatus: "completed",
        eventTimestamp: new Date(),
        locationId: 1,
        description: "NK cells collected",
      });

      // Retrieve it
      const retrieved = await caller.cocEvent.getById({ id: event.id });

      expect(retrieved).toBeDefined();
      expect(retrieved?.id).toBe(event.id);
      expect(retrieved?.eventType).toBe("collection_occurred");
    });
  });

  describe("Chain of Identity", () => {
    it("should create COI record", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.chainOfIdentity.create({
        materialId: 1,
        patientCodedId: "PAT-2024-001",
        donorCodedId: "DONOR-2024-001",
        verificationMethod: "barcode_scan" as any,
        verificationStatus: false,
      });

      expect(result).toBeDefined();
      expect(result.id).toBeGreaterThan(0);
      expect(result.verificationStatus).toBe(false);
    });
  });

  describe("Custody Transfer", () => {
    it("should record custody transfer", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.custodyTransfer.create({
        eventId: 1,
        fromOrganizationId: 1,
        toOrganizationId: 2,
        fromPersonName: "John Collector",
        toPersonName: "Jane Courier",
        transferType: "courier_pickup" as any,
      });

      expect(result).toBeDefined();
      expect(result.id).toBeGreaterThan(0);
      expect(result.transferType).toBe("courier_pickup");
    });
  });

  describe("Condition Monitoring", () => {
    it("should record condition log", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.conditionLog.create({
        eventId: 1,
        temperature: 4.5,
        temperatureUnit: "celsius" as any,
        humidity: 45,
        packagingIntegrity: "intact" as any,
        cryoshipper_id: "CRYO-001",
        shockIndicator: false,
      });

      expect(result).toBeDefined();
      expect(result.id).toBeGreaterThan(0);
      expect(result.temperature).toBe(4.5);
      expect(result.temperatureUnit).toBe("celsius");
    });
  });

  describe("Quality Checks", () => {
    it("should record quality check", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.qualityCheck.create({
        eventId: 1,
        qcType: "viability" as any,
        passedCriteria: true,
        notes: "Viability 95%",
      });

      expect(result).toBeDefined();
      expect(result.id).toBeGreaterThan(0);
      expect(result.passedCriteria).toBe(true);
      expect(result.qcType).toBe("viability");
    });
  });

  describe("Exception Handling", () => {
    it("should record exception", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.exceptionRecord.create({
        eventId: 1,
        exceptionType: "temperature_deviation",
        exceptionCode: "TEMP-001",
        severity: "high",
        description: "Temperature dropped below 2°C during transport",
        correctiveAction: "Product quarantined for investigation",
        resolutionStatus: "pending",
      });

      expect(result).toBeDefined();
      expect(result.id).toBeGreaterThan(0);
      expect(result.severity).toBe("high");
      expect(result.exceptionType).toBe("temperature_deviation");
    });
  });

  describe("Audit Trail", () => {
    it("should list audit records", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.audit.list({ limit: 50, offset: 0 });

      expect(Array.isArray(result)).toBe(true);
    });

    it("audit records should have required fields", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const records = await caller.audit.list({ limit: 10, offset: 0 });

      if (records.length > 0) {
        const record = records[0];
        expect(record).toHaveProperty("id");
        expect(record).toHaveProperty("entityType");
        expect(record).toHaveProperty("entityId");
        expect(record).toHaveProperty("action");
        expect(record).toHaveProperty("changedAt");
        expect(record).toHaveProperty("changedById");
      }
    });
  });

  describe("Material Status Updates", () => {
    it("should create material with initial status", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      // Create material
      const material = await caller.material.create({
        materialType: "intermediate",
        bagId: "BAG-005-2024",
        cassette_id: "CASS-005",
        batchLotId: "BATCH-2024-005",
        quantity: "3000000",
        unit: "cells",
        donorId: "DONOR-005",
        collectionDate: new Date(),
        coiId: 1,
      });

      // Verify material was created
      expect(material).toBeDefined();
      expect(material.id).toBeGreaterThan(0);
    });
  });

  describe("Data Integrity", () => {
    it("should maintain referential integrity", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      // Create material
      const material = await caller.material.create({
        materialType: "final_product",
        bagId: "BAG-006-2024",
        cassette_id: "CASS-006",
        batchLotId: "BATCH-2024-006",
        quantity: "2500000",
        unit: "cells",
        donorId: "DONOR-006",
        collectionDate: new Date(),
        coiId: 1,
      });

      // Create event linked to material
      const event = await caller.cocEvent.create({
        materialId: material.id,
        eventType: "collection_occurred",
        eventStatus: "completed",
        eventTimestamp: new Date(),
        locationId: 1,
        description: "B cells collected",
      });

      // Verify relationship
      const retrievedEvent = await caller.cocEvent.getById({ id: event.id });
      expect(retrievedEvent?.materialId).toBe(material.id);
    });
  });
});
