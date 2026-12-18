import { describe, expect, it } from "vitest";
import { assertGenerationGates, canTransition, providerModeLabel } from "@shared/production-contract";
import { mockStudioProvider, unverifiedLiveProvider } from "./providerAdapters";

describe("CALYVERNE production contract", () => {
  it("accepts only declared shot transitions", () => {
    expect(canTransition("planned", "prompt_ready")).toBe(true);
    expect(canTransition("released", "planned")).toBe(false);
    expect(canTransition("creative_review", "released")).toBe(false);
  });

  it("requires rights and quota gates for every generation mode", () => {
    expect(() => assertGenerationGates({ mode: "mock", rightsApproved: false, quotaApproved: true, providerEnabled: true })).toThrow("RIGHTS_GATE_REQUIRED");
    expect(() => assertGenerationGates({ mode: "mock", rightsApproved: true, quotaApproved: false, providerEnabled: true })).toThrow("QUOTA_GATE_REQUIRED");
    expect(() => assertGenerationGates({ mode: "live", rightsApproved: true, quotaApproved: true, providerEnabled: false })).toThrow("LIVE_PROVIDER_DISABLED");
    expect(() => assertGenerationGates({ mode: "manual", rightsApproved: true, quotaApproved: true, providerEnabled: false })).not.toThrow();
  });

  it("labels mock/manual/live separately", () => {
    expect(providerModeLabel("mock")).toContain("fixture");
    expect(providerModeLabel("manual")).toContain("operator");
    expect(providerModeLabel("live")).toContain("gated");
  });

  it("never claims media from mock or unverified live adapters", async () => {
    const ctx = { mode: "mock" as const, idempotencyKey: "test-key", projectId: "1", rightsApproved: true, quotaApproved: true };
    expect((await mockStudioProvider.generateShot({}, ctx)).mediaCreated).toBe(false);
    expect((await unverifiedLiveProvider.generateShot({}, { ...ctx, mode: "live" })).state).toBe("failed");
  });
});
