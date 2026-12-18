import { describe, expect, it, vi } from "vitest";

vi.mock("@clerk/backend", () => ({
  verifyToken: vi.fn(async () => ({ sub: "user_12345678", sid: "sess_12345678" })),
}));

import { authorizeProject, verifySession, type WorkerEnv } from "./auth";
import { executePipelineGraph } from "./graph";

function dbWithRole(role: string | null) {
  const first = vi.fn(async () => role ? { role } : null);
  return {
    prepare: vi.fn(() => ({ bind: vi.fn(() => ({ first })) })),
    first,
  } as unknown as D1Database;
}

describe("Clerk server-side session verification", () => {
  it("fails closed when token, key, or authorized party configuration is missing", async () => {
    const request = new Request("https://app.example.com/api/v1/projects", { headers: { authorization: "Bearer anything" } });
    const noKey = { DB: dbWithRole("owner"), CLERK_AUTHORIZED_PARTIES: "https://app.example.com" } as WorkerEnv;
    const noParty = { DB: dbWithRole("owner"), CLERK_JWT_KEY: "test-key", CLERK_AUTHORIZED_PARTIES: "" } as WorkerEnv;
    expect(await verifySession(request, noKey)).toBeNull();
    expect(await verifySession(request, noParty)).toBeNull();
    expect(await verifySession(new Request(request.url), { ...noParty, CLERK_AUTHORIZED_PARTIES: "https://app.example.com" })).toBeNull();
  });

  it("returns only the verified Clerk user and session IDs", async () => {
    const env = { DB: dbWithRole("owner"), CLERK_JWT_KEY: "public-jwt-key", CLERK_AUTHORIZED_PARTIES: "https://app.example.com" } as WorkerEnv;
    const user = await verifySession(new Request("https://api.example.com", { headers: { authorization: "Bearer verified-token" } }), env);
    expect(user).toEqual({ id: "user_12345678", sessionId: "sess_12345678" });
  });
});

describe("project-scoped role checks", () => {
  it("permits editor only for allowed edit scope and denies viewer or missing memberships", async () => {
    const editorEnv = { DB: dbWithRole("editor") } as WorkerEnv;
    const viewerEnv = { DB: dbWithRole("viewer") } as WorkerEnv;
    const nonMemberEnv = { DB: dbWithRole(null) } as WorkerEnv;
    expect(await authorizeProject(editorEnv, "project_1234", "user_12345678", "edit")).toBe(true);
    expect(await authorizeProject(viewerEnv, "project_1234", "user_12345678", "edit")).toBe(false);
    expect(await authorizeProject(nonMemberEnv, "project_1234", "intruder_123456", "read")).toBe(false);
    expect(await authorizeProject(viewerEnv, "project_1234", "user_12345678", "read")).toBe(true);
  });
});

describe("LangGraph + LangChain production policy graph", () => {
  it("blocks unresolved rights before any human review can proceed", async () => {
    const result = await executePipelineGraph({ runId: "run_12345678", projectId: "project_1234", actorId: "user_12345678", action: "asset_review", rightsApproved: false });
    expect(result.status).toBe("failed");
    expect(result.errorCode).toBe("RIGHTS_REVIEW_REQUIRED");
    expect(result.policyResult).toBe("rights_review_required");
  });

  it("routes a rights-cleared workflow to a human gate, never auto-release", async () => {
    const result = await executePipelineGraph({ runId: "run_12345678", projectId: "project_1234", actorId: "user_12345678", action: "episode_pipeline", rightsApproved: true });
    expect(result.status).toBe("waiting_for_review");
    expect(result.reviewRequired).toBe(true);
    expect(result.policyResult).toBe("rights_gate_passed");
    expect(JSON.stringify(result)).not.toContain("released");
  });
});
