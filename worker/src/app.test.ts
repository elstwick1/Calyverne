import { describe, expect, it, vi } from "vitest";

vi.mock("@clerk/backend", () => ({
  verifyToken: vi.fn(async () => ({ sub: "user_12345678", sid: "sess_12345678" })),
}));

import { api } from "./app";
import type { WorkerEnv } from "./auth";

function envWithRole(role: string | null) {
  const statements: string[] = [];
  const runs = new Map<string, { id: string; status: string }>();
  const db = {
    prepare: vi.fn((sql: string) => {
      statements.push(sql);
      return {
        bind: vi.fn((...values: unknown[]) => ({
          first: vi.fn(async () => {
            if (role && sql.includes("SELECT wm.role")) return { role };
            if (sql.includes("SELECT id, status FROM workflow_runs")) return runs.get(`${values[0]}:${values[1]}`) ?? null;
            if (sql.includes("SELECT project_id, status, attempt, error_code, input_json FROM workflow_runs")) return { project_id: "project_1234", status: "failed", attempt: 1, error_code: "WORKFLOW_STEP_FAILED", input_json: JSON.stringify({ runId: "run_12345678", projectId: "project_1234", actorId: "user_12345678", action: "episode_pipeline", rightsApproved: true }) };
            if (sql.includes("SELECT project_id, status FROM workflow_runs")) return { project_id: "project_1234", status: "running" };
            if (sql.includes("SELECT project_id, status, created_by FROM workflow_runs")) return { project_id: "project_1234", status: "waiting_for_review", created_by: "user_12345678" };
            return null;
          }),
          run: vi.fn(async () => {
            if (sql.startsWith("INSERT OR IGNORE INTO workflow_runs")) {
              const key = `${values[1]}:${values[4]}`;
              if (runs.has(key)) return { success: true, meta: { changes: 0 } };
              runs.set(key, { id: String(values[0]), status: "queued" });
            }
            return { success: true, meta: { changes: 1 } };
          }),
          all: vi.fn(async () => ({ results: [] })),
        })),
      };
    }),
  };
  const put = vi.fn(async () => ({ key: "asset" }));
  const del = vi.fn(async () => undefined);
  const env = {
    DB: db,
    MEDIA: { put, delete: del },
    PIPELINE: { create: vi.fn(async () => ({})), get: vi.fn(async () => ({ restart: vi.fn(async () => undefined), terminate: vi.fn(async () => undefined), sendEvent: vi.fn(async () => undefined) })) },
    APP_ENV: "test",
    CLERK_JWT_KEY: "test-public-jwt-key",
    CLERK_AUTHORIZED_PARTIES: "https://app.example.com",
    MAX_UPLOAD_BYTES: "20971520",
  } as unknown as WorkerEnv;
  return { env, put, del, statements };
}

const bearer = { authorization: "Bearer test-session-token" };

describe("Worker API security and manual media intake", () => {
  it("exposes only a non-sensitive readiness endpoint without a Clerk session", async () => {
    const { env } = envWithRole(null);
    const response = await api.fetch(new Request("https://api.example.com/api/v1/health"), env);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "ok", runtime: "cloudflare-worker" });
  });

  it("rejects anonymous production API requests with no session", async () => {
    const { env } = envWithRole("owner");
    const response = await api.fetch(new Request("https://api.example.com/api/v1/workspaces"), env);
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ error: { code: "UNAUTHORIZED" } });
  });

  it("does not disclose a project to a user without project membership", async () => {
    const { env } = envWithRole(null);
    const request = new Request("https://api.example.com/api/v1/projects/project_1234/assets", { method: "POST", headers: { ...bearer, "content-type": "image/png", "x-filename": "art.png" }, body: "fake" });
    const response = await api.fetch(request, env);
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ error: { code: "NOT_FOUND" } });
  });

  it("rejects dangerous MIME types before R2 writes", async () => {
    const { env, put } = envWithRole("editor");
    const request = new Request("https://api.example.com/api/v1/projects/project_1234/assets", { method: "POST", headers: { ...bearer, "content-type": "application/x-msdownload", "x-filename": "payload.exe" }, body: "binary" });
    const response = await api.fetch(request, env);
    expect(response.status).toBe(415);
    expect(put).not.toHaveBeenCalled();
  });

  it("rejects a mismatching client checksum before writing an object", async () => {
    const { env, put } = envWithRole("editor");
    const request = new Request("https://api.example.com/api/v1/projects/project_1234/assets", {
      method: "POST",
      headers: { ...bearer, "content-type": "image/png", "x-filename": "concept.png", "x-content-sha256": "0".repeat(64) },
      body: "manual-asset-bytes",
    });
    const response = await api.fetch(request, env);
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { code: "CHECKSUM_MISMATCH" } });
    expect(put).not.toHaveBeenCalled();
  });

  it("stores accepted manual upload metadata with SHA-256 and review-required rights", async () => {
    const { env, put } = envWithRole("editor");
    const bytes = new TextEncoder().encode("approved-manual-intake-test");
    const request = new Request("https://api.example.com/api/v1/projects/project_1234/assets", {
      method: "POST",
      headers: { ...bearer, "content-type": "image/png", "x-filename": "concept.png", "x-source-tool": "genspark-manual", "x-provenance-ref": "brief-v1" },
      body: bytes,
    });
    const response = await api.fetch(request, env);
    expect(response.status).toBe(201);
    expect(put).toHaveBeenCalledOnce();
    expect(await response.json()).toMatchObject({ asset: { projectId: "project_1234", byteSize: bytes.byteLength, rightsStatus: "review_required", sourceTool: "genspark-manual" } });
  });

  it("deduplicates repeated workflow submissions by project and idempotency key", async () => {
    const { env } = envWithRole("editor");
    const create = vi.fn(async () => ({}));
    (env.PIPELINE as unknown as { create: typeof create }).create = create;
    const url = "https://api.example.com/api/v1/projects/project_1234/workflows";
    const makeRequest = () => new Request(url, { method: "POST", headers: { ...bearer, "content-type": "application/json", "idempotency-key": "episode-1-pass-001" }, body: JSON.stringify({ kind: "episode_pipeline" }) });
    const first = await api.fetch(makeRequest(), env);
    const second = await api.fetch(makeRequest(), env);
    expect(first.status).toBe(202);
    expect(second.status).toBe(200);
    expect(await second.json()).toMatchObject({ deduplicated: true });
    expect(create).toHaveBeenCalledOnce();
  });

  it("prevents workflow authors from approving their own review checkpoint", async () => {
    const { env } = envWithRole("reviewer");
    const request = new Request("https://api.example.com/api/v1/workflows/run_12345678/review", { method: "POST", headers: { ...bearer, "content-type": "application/json" }, body: JSON.stringify({ decision: "approved" }) });
    const response = await api.fetch(request, env);
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ error: { code: "FORBIDDEN" } });
  });

  it("retries a system workflow failure through a bounded durable Workflow restart", async () => {
    const { env } = envWithRole("admin");
    const restart = vi.fn(async () => undefined);
    (env.PIPELINE as unknown as { get: () => Promise<{ restart: typeof restart }> }).get = vi.fn(async () => ({ restart }));
    const response = await api.fetch(new Request("https://api.example.com/api/v1/workflows/run_12345678/retry", { method: "POST", headers: bearer }), env);
    expect(response.status).toBe(202);
    expect(await response.json()).toMatchObject({ status: "queued", attempt: 2 });
    expect(restart).toHaveBeenCalledWith({ from: { name: "mark-running", type: "do" } });
  });

  it("terminates an active workflow only through owner/admin scope", async () => {
    const { env } = envWithRole("admin");
    const terminate = vi.fn(async () => undefined);
    (env.PIPELINE as unknown as { get: () => Promise<{ terminate: typeof terminate }> }).get = vi.fn(async () => ({ terminate }));
    const response = await api.fetch(new Request("https://api.example.com/api/v1/workflows/run_12345678/cancel", { method: "POST", headers: bearer }), env);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "cancelled" });
    expect(terminate).toHaveBeenCalledOnce();
  });
});
