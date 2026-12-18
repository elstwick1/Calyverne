import { verifyToken } from "@clerk/backend";
import type { PipelineParams } from "./types";

export interface WorkerEnv {
  DB: D1Database;
  MEDIA: R2Bucket;
  PIPELINE: Workflow<PipelineParams>;
  APP_ENV: string;
  MAX_UPLOAD_BYTES?: string;
  CLERK_JWT_KEY?: string;
  CLERK_AUTHORIZED_PARTIES?: string;
}

export interface AuthenticatedUser {
  id: string;
  sessionId: string;
}

export async function verifySession(request: Request, env: WorkerEnv): Promise<AuthenticatedUser | null> {
  const key = env.CLERK_JWT_KEY?.trim();
  const header = request.headers.get("authorization");
  const match = header?.match(/^Bearer ([^\s]+)$/);
  if (!key || !match) return null;

  const parties = (env.CLERK_AUTHORIZED_PARTIES ?? "")
    .split(",")
    .map(value => value.trim())
    .filter(Boolean);
  if (parties.length === 0) return null;

  try {
    const claims = await verifyToken(match[1], { jwtKey: key, authorizedParties: parties });
    const id = typeof claims.sub === "string" ? claims.sub : "";
    const sessionId = typeof claims.sid === "string" ? claims.sid : "";
    return id && sessionId ? { id, sessionId } : null;
  } catch {
    return null;
  }
}

export type WorkspaceRole = "owner" | "admin" | "editor" | "reviewer" | "viewer";

const permissionRoles: Record<string, WorkspaceRole[]> = {
  read: ["owner", "admin", "editor", "reviewer", "viewer"],
  edit: ["owner", "admin", "editor"],
  review: ["owner", "admin", "reviewer"],
  manage: ["owner", "admin"],
};

export async function authorizeProject(
  env: WorkerEnv,
  projectId: string,
  userId: string,
  permission: keyof typeof permissionRoles,
): Promise<boolean> {
  const row = await env.DB.prepare(
    `SELECT wm.role FROM worker_projects p
     JOIN workspace_memberships wm ON wm.workspace_id = p.workspace_id
     WHERE p.id = ?1 AND wm.clerk_user_id = ?2 AND p.status = 'active' LIMIT 1`,
  )
    .bind(projectId, userId)
    .first<{ role: WorkspaceRole }>();
  return Boolean(row && permissionRoles[permission].includes(row.role));
}
