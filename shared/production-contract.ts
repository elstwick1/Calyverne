export type ProviderMode = "live" | "mock" | "manual";
export type ShotStatus =
  | "planned"
  | "prompt_ready"
  | "reference_ready"
  | "generation_queued"
  | "generating"
  | "generated"
  | "technical_check"
  | "creative_review"
  | "approved"
  | "assembly_ready"
  | "assembled"
  | "final_review"
  | "released"
  | "needs_revision"
  | "failed"
  | "blocked"
  | "rights_hold"
  | "rejected"
  | "qa_fail";

export const shotTransitions: Record<string, string[]> = {
  planned: ["prompt_ready", "blocked"],
  prompt_ready: ["reference_ready", "needs_revision", "blocked"],
  reference_ready: ["generation_queued", "needs_revision"],
  generation_queued: ["generating", "failed", "quota_blocked"],
  generating: ["generated", "failed", "cancelled"],
  generated: ["technical_check", "needs_revision"],
  technical_check: ["creative_review", "qa_fail"],
  creative_review: ["approved", "needs_revision", "rejected", "rights_hold"],
  approved: ["assembly_ready"],
  assembly_ready: ["assembled"],
  assembled: ["final_review", "needs_revision"],
  final_review: ["released", "needs_revision"],
  needs_revision: ["prompt_ready", "reference_ready", "rejected"],
  failed: ["generation_queued", "rejected"],
  blocked: ["planned", "prompt_ready"],
  rights_hold: ["creative_review", "rejected"],
  rejected: ["planned"],
  released: [],
};

export function canTransition(from: string, to: string) {
  return shotTransitions[from]?.includes(to) ?? false;
}

export function providerModeLabel(mode: ProviderMode) {
  return mode === "mock" ? "MOCK · fixture only" : mode === "manual" ? "MANUAL · operator supplied" : "LIVE · gated provider";
}

export function assertGenerationGates(input: {
  mode: ProviderMode;
  rightsApproved: boolean;
  quotaApproved: boolean;
  providerEnabled: boolean;
}) {
  if (input.mode === "live" && !input.providerEnabled) throw new Error("LIVE_PROVIDER_DISABLED");
  if (!input.rightsApproved) throw new Error("RIGHTS_GATE_REQUIRED");
  if (!input.quotaApproved) throw new Error("QUOTA_GATE_REQUIRED");
}
