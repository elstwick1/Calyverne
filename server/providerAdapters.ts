import type { ProviderMode } from "@shared/production-contract";

export type ProviderJobState = "queued" | "running" | "succeeded" | "failed" | "cancelled";

export interface ProviderContext {
  mode: ProviderMode;
  idempotencyKey: string;
  projectId: string;
  rightsApproved: boolean;
  quotaApproved: boolean;
}

export interface ProviderJob {
  provider: string;
  model: string;
  providerJobId?: string;
  state: ProviderJobState;
  mediaCreated: boolean;
  evidence: "fixture" | "operator_import" | "provider_response";
  message: string;
}

export interface ImageProvider {
  id: string;
  generate(input: Record<string, unknown>, ctx: ProviderContext): Promise<ProviderJob>;
}

export interface VideoProvider {
  id: string;
  generateShot(input: Record<string, unknown>, ctx: ProviderContext): Promise<ProviderJob>;
}

export interface AudioProvider {
  id: string;
  generateVoice?(input: Record<string, unknown>, ctx: ProviderContext): Promise<ProviderJob>;
  generateMusic?(input: Record<string, unknown>, ctx: ProviderContext): Promise<ProviderJob>;
  generateSfx?(input: Record<string, unknown>, ctx: ProviderContext): Promise<ProviderJob>;
}

export interface MediaAssembler {
  id: string;
  assemble(input: { shotIds: number[]; profile: string }): Promise<{ status: "blocked" | "queued"; mediaCreated: boolean; manifest: string }>;
}

export const mockStudioProvider: VideoProvider = {
  id: "mock-studio",
  async generateShot() {
    return {
      provider: "mock-studio",
      model: "fixture-v1",
      state: "queued",
      mediaCreated: false,
      evidence: "fixture",
      message: "Fixture queued. No provider call, credits, media bytes, or rights clearance were created.",
    };
  },
};

export const manualImportProvider: VideoProvider = {
  id: "manual-import",
  async generateShot() {
    return {
      provider: "manual-import",
      model: "operator-supplied",
      state: "queued",
      mediaCreated: false,
      evidence: "operator_import",
      message: "Manual route reserved for an operator-supplied file. Attach and review provenance before selection.",
    };
  },
};

export const unverifiedLiveProvider: VideoProvider = {
  id: "unverified-live",
  async generateShot() {
    return {
      provider: "unverified-live",
      model: "disabled",
      state: "failed",
      mediaCreated: false,
      evidence: "provider_response",
      message: "Live providers remain disabled until API access, quota, privacy, and commercial rights are verified.",
    };
  },
};
