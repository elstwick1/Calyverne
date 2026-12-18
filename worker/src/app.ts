import { Hono } from "hono";
import { authorizeProject, verifySession, type AuthenticatedUser, type WorkerEnv } from "./auth";

const ID = /^[A-Za-z0-9_-]{8,80}$/;
const SAFE_FILENAME = /^[^\\/\\\\\u0000-\u001f]{1,255}$/;
const ALLOWED_MIME = new Set(["image/png", "image/jpeg", "image/webp", "video/mp4", "audio/mpeg", "audio/wav", "audio/mp4", "application/pdf"]);
const MAX_BYTES = 20 * 1024 * 1024;

type Variables = { user: AuthenticatedUser };
export const api = new Hono<{ Bindings: WorkerEnv; Variables: Variables }>();

api.use("/api/v1/*", async (c, next) => {
  if (c.req.method === "GET" && c.req.path === "/api/v1/health") return next();
  const user = await verifySession(c.req.raw, c.env);
  if (!user) return c.json({ error: { code: "UNAUTHORIZED", message: "A valid Clerk session is required." } }, 401);
  c.set("user", user);
  await next();
});

api.get("/api/v1/health", c => c.json({ status: "ok", runtime: "cloudflare-worker", environment: c.env.APP_ENV ?? "unconfigured" }));

api.post("/api/v1/workspaces", async c => {
  const user = c.get("user");
  const body = await c.req.json<{ name?: unknown; projectName?: unknown }>().catch(() => null);
  if (!body || typeof body.name !== "string" || body.name.trim().length < 1 || body.name.trim().length > 120) {
    return c.json({ error: { code: "VALIDATION_ERROR", message: "name must be 1–120 characters." } }, 400);
  }
  const workspaceId = crypto.randomUUID();
  const projectId = crypto.randomUUID();
  const statements = [
    c.env.DB.prepare("INSERT INTO workspaces (id, name, created_by) VALUES (?1, ?2, ?3)").bind(workspaceId, body.name.trim(), user.id),
    c.env.DB.prepare("INSERT INTO workspace_memberships (workspace_id, clerk_user_id, role) VALUES (?1, ?2, 'owner')").bind(workspaceId, user.id),
  ];
  const projectName = typeof body.projectName === "string" ? body.projectName.trim() : "Initial project";
  if (projectName.length < 1 || projectName.length > 160) return c.json({ error: { code: "VALIDATION_ERROR", message: "projectName must be 1–160 characters." } }, 400);
  statements.push(c.env.DB.prepare("INSERT INTO worker_projects (id, workspace_id, name, created_by) VALUES (?1, ?2, ?3, ?4)").bind(projectId, workspaceId, projectName, user.id));
  await c.env.DB.batch(statements);
  return c.json({ workspace: { id: workspaceId, name: body.name.trim() }, project: { id: projectId, name: projectName } }, 201);
});

api.get("/api/v1/workspaces/:workspaceId/projects", async c => {
  const user = c.get("user");
  const workspaceId = c.req.param("workspaceId");
  const membership = await c.env.DB.prepare("SELECT 1 AS ok FROM workspace_memberships WHERE workspace_id = ?1 AND clerk_user_id = ?2 LIMIT 1").bind(workspaceId, user.id).first();
  if (!membership) return c.json({ error: { code: "NOT_FOUND", message: "Workspace not found." } }, 404);
  const rows = await c.env.DB.prepare("SELECT id, name, status, created_at, updated_at FROM worker_projects WHERE workspace_id = ?1 ORDER BY created_at DESC").bind(workspaceId).all();
  return c.json({ projects: rows.results });
});

api.post("/api/v1/workspaces/:workspaceId/memberships", async c => {
  const user = c.get("user");
  const workspaceId = c.req.param("workspaceId");
  const body = await c.req.json<{ clerkUserId?: unknown; role?: unknown }>().catch(() => null);
  const targetId = typeof body?.clerkUserId === "string" ? body.clerkUserId.trim() : "";
  if (!ID.test(workspaceId) || !/^user_[A-Za-z0-9_-]{8,80}$/.test(targetId) || !["admin", "editor", "reviewer", "viewer"].includes(String(body?.role))) {
    return c.json({ error: { code: "VALIDATION_ERROR", message: "Workspace ID, existing Clerk user ID, and admin/editor/reviewer/viewer role are required." } }, 400);
  }
  const actor = await c.env.DB.prepare("SELECT role FROM workspace_memberships WHERE workspace_id = ?1 AND clerk_user_id = ?2 LIMIT 1").bind(workspaceId, user.id).first<{ role: string }>();
  if (!actor || !["owner", "admin"].includes(actor.role)) return c.json({ error: { code: "FORBIDDEN", message: "Workspace owner/admin permission is required." } }, 403);
  if (targetId === user.id) return c.json({ error: { code: "VALIDATION_ERROR", message: "You cannot grant a new role to yourself." } }, 400);
  await c.env.DB.prepare("INSERT INTO workspace_memberships (workspace_id, clerk_user_id, role) VALUES (?1, ?2, ?3) ON CONFLICT(workspace_id, clerk_user_id) DO UPDATE SET role = excluded.role WHERE workspace_memberships.role != 'owner'")
    .bind(workspaceId, targetId, body?.role).run();
  return c.json({ workspaceId, clerkUserId: targetId, role: body?.role, invitationSent: false }, 200);
});

api.post("/api/v1/projects", async c => {
  const user = c.get("user");
  const body = await c.req.json<{ workspaceId?: unknown; name?: unknown }>().catch(() => null);
  if (!body || typeof body.workspaceId !== "string" || typeof body.name !== "string" || !ID.test(body.workspaceId) || body.name.trim().length < 1 || body.name.trim().length > 160) {
    return c.json({ error: { code: "VALIDATION_ERROR", message: "workspaceId and a 1–160 character project name are required." } }, 400);
  }
  const membership = await c.env.DB.prepare("SELECT role FROM workspace_memberships WHERE workspace_id = ?1 AND clerk_user_id = ?2 LIMIT 1").bind(body.workspaceId, user.id).first<{ role: string }>();
  if (!membership || !["owner", "admin", "editor"].includes(membership.role)) return c.json({ error: { code: "FORBIDDEN", message: "Workspace editor permission is required." } }, 403);
  const id = crypto.randomUUID();
  await c.env.DB.prepare("INSERT INTO worker_projects (id, workspace_id, name, created_by) VALUES (?1, ?2, ?3, ?4)").bind(id, body.workspaceId, body.name.trim(), user.id).run();
  return c.json({ project: { id, workspaceId: body.workspaceId, name: body.name.trim() } }, 201);
});

async function readBoundedBody(request: Request, limit: number): Promise<Uint8Array | null> {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const result = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.byteLength; }
  return result;
}

api.post("/api/v1/projects/:projectId/assets", async c => {
  const user = c.get("user");
  const projectId = c.req.param("projectId");
  if (!ID.test(projectId) || !(await authorizeProject(c.env, projectId, user.id, "edit"))) return c.json({ error: { code: "NOT_FOUND", message: "Project not found." } }, 404);
  const mime = c.req.header("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
  const filename = c.req.header("x-filename") ?? "";
  const sourceTool = c.req.header("x-source-tool") ?? "operator-upload";
  const provenanceRef = c.req.header("x-provenance-ref") ?? "";
  if (!ALLOWED_MIME.has(mime)) return c.json({ error: { code: "UNSUPPORTED_MEDIA_TYPE", message: "Allowed: PNG/JPEG/WebP, MP4, MPEG/WAV/M4A audio, or PDF." } }, 415);
  if (!SAFE_FILENAME.test(filename)) return c.json({ error: { code: "VALIDATION_ERROR", message: "A safe x-filename (1–255 chars) is required." } }, 400);
  const limit = Math.min(Number(c.env.MAX_UPLOAD_BYTES) || MAX_BYTES, MAX_BYTES);
  const statedLength = Number(c.req.header("content-length") ?? 0);
  if (statedLength > limit) return c.json({ error: { code: "PAYLOAD_TOO_LARGE", message: "Upload exceeds the configured 20 MiB limit." } }, 413);
  const bytes = await readBoundedBody(c.req.raw, limit);
  if (!bytes?.byteLength) return c.json({ error: { code: "PAYLOAD_TOO_LARGE", message: "A non-empty body up to 20 MiB is required." } }, 413);
  const hashBuffer = await crypto.subtle.digest("SHA-256", Uint8Array.from(bytes).buffer);
  const checksum = [...new Uint8Array(hashBuffer)].map(value => value.toString(16).padStart(2, "0")).join("");
  const suppliedChecksum = c.req.header("x-content-sha256");
  if (suppliedChecksum && suppliedChecksum.toLowerCase() !== checksum) return c.json({ error: { code: "CHECKSUM_MISMATCH", message: "SHA-256 did not match uploaded bytes." } }, 400);
  const id = crypto.randomUUID();
  const key = `workspaces/${projectId}/assets/${id}`;
  await c.env.MEDIA.put(key, bytes, { httpMetadata: { contentType: mime }, customMetadata: { checksum, uploadedBy: user.id } });
  const provenance = JSON.stringify({ sourceTool: sourceTool.slice(0, 80), reference: provenanceRef.slice(0, 200), checksum, importedBy: user.id, rightsStatus: "review_required" });
  try {
    await c.env.DB.prepare("INSERT INTO asset_objects (id, project_id, r2_key, filename, mime_type, byte_size, sha256, uploaded_by, source_tool, provenance_json) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)")
      .bind(id, projectId, key, filename, mime, bytes.byteLength, checksum, user.id, sourceTool.slice(0, 80), provenance).run();
  } catch (error) {
    await c.env.MEDIA.delete(key).catch(() => undefined);
    throw error;
  }
  return c.json({ asset: { id, projectId, mimeType: mime, byteSize: bytes.byteLength, sha256: checksum, rightsStatus: "review_required", sourceTool } }, 201);
});

api.post("/api/v1/projects/:projectId/workflows", async c => {
  const user = c.get("user");
  const projectId = c.req.param("projectId");
  if (!ID.test(projectId) || !(await authorizeProject(c.env, projectId, user.id, "edit"))) return c.json({ error: { code: "NOT_FOUND", message: "Project not found." } }, 404);
  const body = await c.req.json<{ kind?: unknown; rightsApproved?: unknown }>().catch(() => null);
  const idempotencyKey = c.req.header("idempotency-key") ?? "";
  if (!body || !["asset_review", "episode_pipeline"].includes(String(body.kind)) || idempotencyKey.length < 8 || idempotencyKey.length > 160) {
    return c.json({ error: { code: "VALIDATION_ERROR", message: "kind and an 8–160 character Idempotency-Key are required." } }, 400);
  }
  if (body.rightsApproved === true && !(await authorizeProject(c.env, projectId, user.id, "review"))) {
    return c.json({ error: { code: "FORBIDDEN", message: "Only a reviewer may attest that the rights gate was reviewed." } }, 403);
  }
  const existing = await c.env.DB.prepare("SELECT id, status FROM workflow_runs WHERE project_id = ?1 AND idempotency_key = ?2 LIMIT 1").bind(projectId, idempotencyKey).first<{ id: string; status: string }>();
  if (existing) return c.json({ workflow: existing, deduplicated: true }, 200);
  const id = crypto.randomUUID();
  const input = { runId: id, projectId, actorId: user.id, action: body.kind as "asset_review" | "episode_pipeline", rightsApproved: body.rightsApproved === true };
  const inserted = await c.env.DB.prepare("INSERT OR IGNORE INTO workflow_runs (id, project_id, created_by, kind, status, idempotency_key, input_json) VALUES (?1, ?2, ?3, ?4, 'queued', ?5, ?6)")
    .bind(id, projectId, user.id, input.action, idempotencyKey, JSON.stringify(input)).run();
  if (inserted.meta.changes === 0) {
    const duplicate = await c.env.DB.prepare("SELECT id, status FROM workflow_runs WHERE project_id = ?1 AND idempotency_key = ?2 LIMIT 1").bind(projectId, idempotencyKey).first<{ id: string; status: string }>();
    if (duplicate) return c.json({ workflow: duplicate, deduplicated: true }, 200);
    return c.json({ error: { code: "IDEMPOTENCY_CONFLICT", message: "Request conflicted; retry with the same key." } }, 409);
  }
  try {
    await c.env.PIPELINE.create({ id, params: input });
  } catch {
    await c.env.DB.prepare("UPDATE workflow_runs SET status = 'failed', error_code = 'WORKFLOW_START_FAILED', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?1").bind(id).run();
    return c.json({ error: { code: "WORKFLOW_START_FAILED", message: "Durable workflow could not be started; no provider was called." } }, 503);
  }
  await c.env.DB.prepare("INSERT INTO workflow_events (id, run_id, actor_clerk_user_id, event_type, safe_payload_json) VALUES (?1, ?2, ?3, 'queued', '{}')").bind(crypto.randomUUID(), id, user.id).run();
  return c.json({ workflow: { id, status: "queued", kind: input.action }, deduplicated: false }, 202);
});

api.get("/api/v1/workflows/:runId", async c => {
  const user = c.get("user");
  const runId = c.req.param("runId");
  const row = await c.env.DB.prepare("SELECT w.id, w.project_id, w.kind, w.status, w.attempt, w.error_code, w.created_at, w.updated_at FROM workflow_runs w WHERE w.id = ?1").bind(runId).first<{ project_id: string }>();
  if (!row || !(await authorizeProject(c.env, row.project_id, user.id, "read"))) return c.json({ error: { code: "NOT_FOUND", message: "Workflow not found." } }, 404);
  const events = await c.env.DB.prepare("SELECT event_type, safe_payload_json, created_at FROM workflow_events WHERE run_id = ?1 ORDER BY created_at").bind(runId).all();
  return c.json({ workflow: row, events: events.results });
});

api.post("/api/v1/workflows/:runId/retry", async c => {
  const user = c.get("user");
  const runId = c.req.param("runId");
  const row = await c.env.DB.prepare("SELECT project_id, status, attempt, error_code, input_json FROM workflow_runs WHERE id = ?1").bind(runId)
    .first<{ project_id: string; status: string; attempt: number; error_code: string | null; input_json: string }>();
  if (!row || !(await authorizeProject(c.env, row.project_id, user.id, "manage"))) return c.json({ error: { code: "NOT_FOUND", message: "Workflow not found." } }, 404);
  if (row.status !== "failed" || row.attempt >= 5 || !["WORKFLOW_STEP_FAILED", "WORKFLOW_START_FAILED", "WORKFLOW_RETRY_START_FAILED"].includes(row.error_code ?? "")) {
    return c.json({ error: { code: "RETRY_NOT_ALLOWED", message: "Only system failures may be retried, with a maximum of five attempts; rights holds and human rejections are terminal." } }, 409);
  }
  const reset = await c.env.DB.prepare("UPDATE workflow_runs SET status = 'queued', error_code = NULL, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?1 AND status = 'failed' AND attempt < 5").bind(runId).run();
  if (reset.meta.changes === 0) return c.json({ error: { code: "RETRY_NOT_ALLOWED", message: "Workflow state changed; fetch its latest status." } }, 409);
  try {
    if (row.error_code === "WORKFLOW_START_FAILED") {
      await c.env.PIPELINE.create({ id: runId, params: JSON.parse(row.input_json) });
    } else {
      await (await c.env.PIPELINE.get(runId)).restart({ from: { name: "mark-running", type: "do" } });
    }
  } catch {
    await c.env.DB.prepare("UPDATE workflow_runs SET status = 'failed', error_code = 'WORKFLOW_RETRY_START_FAILED', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?1").bind(runId).run();
    return c.json({ error: { code: "WORKFLOW_RETRY_START_FAILED", message: "Workflow restart failed; inspect status before trying again." } }, 503);
  }
  await c.env.DB.prepare("INSERT INTO workflow_events (id, run_id, actor_clerk_user_id, event_type, safe_payload_json) VALUES (?1, ?2, ?3, 'retry_requested', ?4)")
    .bind(crypto.randomUUID(), runId, user.id, JSON.stringify({ previousError: row.error_code, nextAttempt: row.attempt + 1 })).run();
  return c.json({ workflowId: runId, status: "queued", attempt: row.attempt + 1 }, 202);
});

api.post("/api/v1/workflows/:runId/review", async c => {
  const user = c.get("user");
  const runId = c.req.param("runId");
  const body = await c.req.json<{ decision?: unknown; notes?: unknown }>().catch(() => null);
  if (!body || !["approved", "rejected"].includes(String(body.decision)) || (typeof body.notes === "string" && body.notes.length > 2000)) return c.json({ error: { code: "VALIDATION_ERROR", message: "decision must be approved or rejected; notes limit is 2000 characters." } }, 400);
  const run = await c.env.DB.prepare("SELECT project_id, status, created_by FROM workflow_runs WHERE id = ?1").bind(runId).first<{ project_id: string; status: string; created_by: string }>();
  if (!run || !(await authorizeProject(c.env, run.project_id, user.id, "review"))) return c.json({ error: { code: "NOT_FOUND", message: "Workflow not found." } }, 404);
  if (run.created_by === user.id) return c.json({ error: { code: "FORBIDDEN", message: "A workflow creator cannot approve or reject their own work." } }, 403);
  if (run.status !== "waiting_for_review") return c.json({ error: { code: "INVALID_STATE", message: "This workflow is not waiting for human review." } }, 409);
  const decision = body.decision as "approved" | "rejected";
  const approval = await c.env.DB.prepare("INSERT OR IGNORE INTO release_approvals (id, project_id, run_id, reviewer_clerk_user_id, decision, notes) VALUES (?1, ?2, ?3, ?4, ?5, ?6)")
    .bind(crypto.randomUUID(), run.project_id, runId, user.id, decision, typeof body.notes === "string" ? body.notes : "").run();
  if (approval.meta.changes === 0) return c.json({ error: { code: "REVIEW_ALREADY_RECORDED", message: "A human decision has already been recorded for this workflow." } }, 409);
  await (await c.env.PIPELINE.get(runId)).sendEvent({ type: "review", payload: { decision, actorId: user.id } });
  return c.json({ workflowId: runId, decision, autoPublish: false }, 202);
});

api.post("/api/v1/workflows/:runId/cancel", async c => {
  const user = c.get("user");
  const runId = c.req.param("runId");
  const row = await c.env.DB.prepare("SELECT project_id, status FROM workflow_runs WHERE id = ?1").bind(runId).first<{ project_id: string; status: string }>();
  if (!row || !(await authorizeProject(c.env, row.project_id, user.id, "manage"))) return c.json({ error: { code: "NOT_FOUND", message: "Workflow not found." } }, 404);
  if (!["queued", "running", "waiting_for_review"].includes(row.status)) return c.json({ error: { code: "INVALID_STATE", message: "Only active workflows can be cancelled." } }, 409);
  await (await c.env.PIPELINE.get(runId)).terminate();
  await c.env.DB.prepare("UPDATE workflow_runs SET status = 'cancelled', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?1 AND status IN ('queued','running','waiting_for_review')").bind(runId).run();
  await c.env.DB.prepare("INSERT INTO workflow_events (id, run_id, actor_clerk_user_id, event_type, safe_payload_json) VALUES (?1, ?2, ?3, 'cancelled', '{}')").bind(crypto.randomUUID(), runId, user.id).run();
  return c.json({ workflowId: runId, status: "cancelled" }, 200);
});

api.notFound(c => c.json({ error: { code: "NOT_FOUND", message: "Route not found." } }, 404));
api.onError((error, c) => {
  const requestId = crypto.randomUUID();
  console.error(JSON.stringify({ code: "WORKER_ERROR", requestId, name: error.name }));
  return c.json({ error: { code: "INTERNAL_ERROR", message: "Request could not be completed.", requestId } }, 500);
});
