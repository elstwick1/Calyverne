import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import {
  approvals,
  assets,
  audiencePosts,
  episodes,
  generationJobs,
  projects,
  providerRegistry,
  qaReviews,
  releasePackages,
  rightsRecords,
  sequences,
  shots,
  users,
  type InsertAsset,
  type InsertEpisode,
  type InsertProject,
  type InsertShot,
  type InsertUser,
} from "../drizzle/schema";
import { canTransition, type ProviderMode } from "@shared/production-contract";
import { manualImportProvider, mockStudioProvider, unverifiedLiveProvider } from "./providerAdapters";
import { ENV } from './_core/env';

// The managed database closes a connection after about 340 seconds without
// traffic, and TCP keep-alive does not prevent it. Keep this pool when changing
// the file: it closes idle connections first, so a request after a quiet period
// does not pick up a connection the server already dropped.
const IDLE_TIMEOUT_MS = 240_000;
const CONNECTION_LOST_CODES = new Set(["PROTOCOL_CONNECTION_LOST", "ECONNRESET", "EPIPE"]);

function isConnectionLost(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" && CONNECTION_LOST_CODES.has(code);
}

function isReadStatement(query: unknown): boolean {
  const sql = typeof query === "string" ? query : (query as { sql?: unknown } | null)?.sql;
  return typeof sql === "string" && /^\s*(select|show)\b/i.test(sql);
}

function createDb(uri: string) {
  const pool = mysql.createPool({
    uri,
    connectionLimit: 10,
    // mysql2 closes idle connections only when maxIdle is below connectionLimit.
    maxIdle: 5,
    idleTimeout: IDLE_TIMEOUT_MS,
  });

  // Retry a read once on another connection when its connection was lost.
  // Writes are not retried: a lost connection cannot tell whether they applied.
  for (const method of ["query", "execute"] as const) {
    const run = pool[method].bind(pool) as (...args: unknown[]) => Promise<unknown>;
    const runWithRetry = async (...args: unknown[]) => {
      try {
        return await run(...args);
      } catch (error) {
        if (!isReadStatement(args[0]) || !isConnectionLost(error)) throw error;
        return run(...args);
      }
    };
    Object.assign(pool, { [method]: runWithRetry });
  }

  return drizzle(pool);
}

let _db: ReturnType<typeof createDb> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = createDb(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

function getAffectedRows(result: unknown): number {
  const header = Array.isArray(result) ? result[0] : result;
  const affectedRows = (header as { affectedRows?: unknown } | null)?.affectedRows;
  return typeof affectedRows === "number" ? affectedRows : 0;
}

function isDuplicateEntryError(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; depth < 4 && current && typeof current === "object"; depth++) {
    const candidate = current as { code?: unknown; errno?: unknown; cause?: unknown };
    if (candidate.code === "ER_DUP_ENTRY" || candidate.errno === 1062) return true;
    current = candidate.cause;
  }
  return false;
}

function safeDbErrorCode(error: unknown): string {
  let current: unknown = error;
  for (let depth = 0; depth < 4 && current && typeof current === "object"; depth++) {
    const candidate = current as { code?: unknown; errno?: unknown; cause?: unknown };
    if (typeof candidate.code === "string" && /^[A-Z0-9_]{1,40}$/.test(candidate.code)) {
      return candidate.code;
    }
    if (typeof candidate.errno === "number" && Number.isInteger(candidate.errno)) {
      return `ERRNO_${candidate.errno}`;
    }
    current = candidate.cause;
  }
  return "UNKNOWN";
}

function buildUserWrite(user: InsertUser): {
  values: InsertUser;
  updateSet: Record<string, unknown>;
} {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const values: InsertUser = {
    openId: user.openId,
  };
  const updateSet: Record<string, unknown> = {};

  const textFields = ["name", "email", "loginMethod", "teamRole"] as const;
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
    values.role = 'admin';
    updateSet.role = 'admin';
  }

  if (!values.lastSignedIn) {
    values.lastSignedIn = new Date();
  }

  if (Object.keys(updateSet).length === 0) {
    updateSet.lastSignedIn = new Date();
  }

  return { values, updateSet };
}

export async function upsertUser(user: InsertUser): Promise<void> {
  const { values, updateSet } = buildUserWrite(user);
  const db = await getDb();
  if (!db) {
    throw new Error("Database is not available");
  }

  try {
    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error(`[Database] Failed to upsert user (${safeDbErrorCode(error)})`);
    throw error;
  }
}

// First-time JWT/Preview sync: insert only when absent so a concurrent OAuth or
// first sync on another instance is never overwritten.
export async function createUserIfAbsent(
  user: InsertUser,
): Promise<{ inserted: boolean }> {
  const { values } = buildUserWrite(user);
  const db = await getDb();
  if (!db) {
    throw new Error("Database is not available");
  }
  try {
    await db.insert(users).values(values);
    return { inserted: true };
  } catch (error) {
    if (isDuplicateEntryError(error)) {
      return { inserted: false };
    }
    console.error(`[Database] Failed to create user (${safeDbErrorCode(error)})`);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Conditional role update: called only when teamRole changes or 401 clears it,
// so unchanged refreshes never write DB or invalidate other instances' TTL.
// The existing unique openId bounds this update to at most one row.
export async function updateUserTeamRole(
  openId: string,
  expectedRole: string | null,
  teamRole: string | null,
  lastSignedIn: Date,
): Promise<{ updated: boolean }> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const result = await db.update(users).set({ teamRole, lastSignedIn }).where(and(
    eq(users.openId, openId),
    expectedRole === null ? isNull(users.teamRole) : eq(users.teamRole, expectedRole),
  ));
  return { updated: getAffectedRows(result) === 1 };
}

type Db = NonNullable<Awaited<ReturnType<typeof getDb>>>;

function insertedId(result: unknown): number {
  const header = Array.isArray(result) ? result[0] : result;
  const id = (header as { insertId?: unknown } | null)?.insertId;
  return typeof id === "number" ? id : Number(id ?? 0);
}

const pilotShots = [
  { shotCode: "S01", shotOrder: 1, durationSeconds: 7, shotType: "Establishing", cameraMotion: "slow drift in", action: "Lumenfall wakes beneath a canopy of memory-lights; the city hums with surrendered stories.", dialogue: null, visualMode: "illustrated still + camera motion", prompt: "Lumenfall at blue hour, memory-powered towers, quiet cinematic illustration, brass lantern glints", status: "prompt_ready" },
  { shotCode: "S02", shotOrder: 2, durationSeconds: 8, shotType: "Medium tracking", cameraMotion: "follow behind", action: "Apprentice Mira crosses the lantern archive carrying a repair kit, moving against the evening shift.", dialogue: "MIRA: Every light remembers someone.", visualMode: "layered 2.5D", prompt: "Mira apprentice lantern keeper in archive corridor, teal shadows, warm practical lights", status: "reference_ready" },
  { shotCode: "S03", shotOrder: 3, durationSeconds: 8, shotType: "Insert close-up", cameraMotion: "rack focus", action: "A damaged lantern flickers with a color no catalog has recorded.", dialogue: null, visualMode: "illustrated still + camera motion", prompt: "mysterious brass lantern, impossible amber-blue flame, tactile archival detail", status: "generated" },
  { shotCode: "S04", shotOrder: 4, durationSeconds: 10, shotType: "Close-up", cameraMotion: "micro push in", action: "Mira touches the glass. A memory surfaces: a child laughing in a city that has not been built.", dialogue: "MIRA: That memory is ahead of us.", visualMode: "AI video shot (mock) ", prompt: "Mira reflected in lantern glass, future child silhouette, restrained dreamlike motion", status: "creative_review" },
  { shotCode: "S05", shotOrder: 5, durationSeconds: 8, shotType: "Over shoulder", cameraMotion: "hold", action: "Orin enters the aisle and sees the flame. He does not reach for it.", dialogue: "ORIN: Then it is not ours to keep.", visualMode: "illustrated still + camera motion", prompt: "Orin in lantern archive, wary guardian, negative space around glowing lantern", status: "planned" },
  { shotCode: "S06", shotOrder: 6, durationSeconds: 8, shotType: "Two shot", cameraMotion: "slow orbit", action: "Nox, a small shadow-cat, circles Mira; the lantern answers with a second pulse.", dialogue: null, visualMode: "layered 2.5D", prompt: "shadow cat Nox circling apprentice Mira, lantern pulses, intimate staging", status: "planned" },
  { shotCode: "S07", shotOrder: 7, durationSeconds: 6, shotType: "Extreme close-up", cameraMotion: "tilt up", action: "The future memory turns toward Mira. The flame writes one word in the air: FIND.", dialogue: "UNKNOWN VOICE: Mira.", visualMode: "illustrated still + camera motion", prompt: "lantern flame forms the word FIND, dark archival room, restrained luminous typography", status: "planned" },
  { shotCode: "S08", shotOrder: 8, durationSeconds: 5, shotType: "Wide pull back", cameraMotion: "pull out", action: "Above Lumenfall, one new light appears beyond the city wall.", dialogue: null, visualMode: "illustrated still + camera motion", prompt: "Lumenfall skyline, one new lantern beyond the wall, quiet hopeful ending", status: "planned" },
];

async function seedPilot(db: Db) {
  const existing = await db.select({ id: projects.id }).from(projects).where(eq(projects.slug, "the-last-lightkeeper")).limit(1);
  if (existing.length > 0) return;

  const projectInsert = await db.insert(projects).values({
    title: "THE LAST LIGHTKEEPER",
    slug: "the-last-lightkeeper",
    logline: "In a city powered by surrendered memories, an apprentice finds a lantern containing the memory of someone not yet born.",
    format: "Short-form animated series",
    audience: "Older kids / family sci-fi",
    status: "preproduction",
    seasonPlan: "Season 1 · 8 episodes",
  });
  const projectId = insertedId(projectInsert);

  const episodeInsert = await db.insert(episodes).values({
    projectId,
    title: "The Lantern That Remembered",
    episodeNumber: 1,
    runtimeSeconds: 60,
    synopsis: "Mira discovers a future memory inside a forbidden lantern, and the city answers with a light beyond its wall.",
    scriptVersion: "script-v0.3",
    status: "preproduction",
  });
  const episodeId = insertedId(episodeInsert);

  const sequenceInsert = await db.insert(sequences).values({
    episodeId,
    name: "The Archive After Shift",
    orderIndex: 1,
    purpose: "Introduce Lumenfall's memory economy and isolate the impossible lantern.",
    location: "Lower Lantern Archive",
    continuityNote: "Lantern starts unlit, then pulses amber-blue after Mira touches the glass.",
  });
  const sequenceId = insertedId(sequenceInsert);

  for (const shot of pilotShots) {
    await db.insert(shots).values({ ...shot, episodeId, sequenceId, providerPreference: "mock-studio" });
  }

  const seededAssets = [
    { name: "Mira · approved character profile", type: "character_bible", version: "v1.2", source: "CALYVERNE canon", provider: "—", model: "—", promptHash: "canon-mira-12", provenanceStatus: "recorded", rightsStatus: "commercial_allowed", reviewStatus: "approved", notes: "Wardrobe lock: indigo work coat, brass repair kit." },
    { name: "Lower Lantern Archive · keyframe", type: "location_reference", version: "v0.4", source: "CALYVERNE concept", provider: "mock-studio", model: "fixture", promptHash: "archive-04", provenanceStatus: "recorded", rightsStatus: "review_required", reviewStatus: "reviewed", notes: "Needs human rights review before public release." },
    { name: "Lantern of the unborn", type: "prop_reference", version: "v1.0", source: "CALYVERNE canon", provider: "—", model: "—", promptHash: "lantern-canon-10", provenanceStatus: "recorded", rightsStatus: "commercial_allowed", reviewStatus: "approved", notes: "Signature prop. Amber-blue flame is canon-locked." },
    { name: "Nox silhouette sheet", type: "character_bible", version: "v0.8", source: "CALYVERNE concept", provider: "mock-studio", model: "fixture", promptHash: "nox-08", provenanceStatus: "recorded", rightsStatus: "review_required", reviewStatus: "needs_revision", notes: "Keep eyes as reflected city lights; no photoreal fur." },
  ];
  for (const asset of seededAssets) await db.insert(assets).values({ ...asset, projectId, episodeId });

  const providers = [
    { name: "mock-studio", capability: "image · video · voice · audio", accessStatus: "free_verified", pricingStatus: "Rp0 demo", rightsStatus: "unverified", notes: "Deterministic fixture adapter only. Creates queue records; no media is generated or claimed live.", lastChecked: "2026-12-17" },
    { name: "local-ffmpeg", capability: "assembly · transcode · captions", accessStatus: "self_hosted", pricingStatus: "Rp0 local", rightsStatus: "depends on inputs", notes: "Assembly integration boundary only; render worker is not connected in this prototype.", lastChecked: "2026-12-17" },
    { name: "external providers", capability: "image · video · voice · audio", accessStatus: "not_connected", pricingStatus: "unknown", rightsStatus: "unverified", notes: "Adapters intentionally not enabled. Verify access, terms, quota, retention and commercial use before connecting.", lastChecked: "not checked" },
  ];
  for (const provider of providers) await db.insert(providerRegistry).values(provider);

  await db.insert(qaReviews).values({
    episodeId,
    scope: "episode readiness",
    checklistJson: JSON.stringify({ shotCoverage: "pass", continuity: "needs_human", audio: "not_started", rights: "review_required", release: "blocked" }),
    decision: "needs_human",
    issues: "Review S04 future-memory visual and confirm all reference rights before assembly.",
  });
  await db.insert(rightsRecords).values({ assetId: null, source: "CALYVERNE original IP", license: "Owned concept / internal canon", commercialUse: "commercial_allowed", evidence: "Project canon record", status: "verified", attribution: "CALYVERNE" });
  await db.insert(approvals).values([
    { episodeId, gate: "canon + story", decision: "approved", reviewer: "Creative Director", notes: "Pilot premise and character context accepted." },
    { episodeId, gate: "creative selection", decision: "pending", reviewer: "Human review required", notes: "S04 is the current creative review point." },
    { episodeId, gate: "rights + provenance", decision: "pending", reviewer: "Human review required", notes: "Location and Nox references need evidence." },
    { episodeId, gate: "final release", decision: "blocked", reviewer: "Human review required", notes: "No automatic publishing. Complete QA, rights, captions and master checks." },
  ]);
  await db.insert(releasePackages).values({
    episodeId,
    platformChecklistJson: JSON.stringify({ youtube: "not_started", instagram: "not_started", tiktok: "not_started" }),
  });
  await db.insert(audiencePosts).values({
    episodeId,
    platform: "YouTube Shorts",
    postDate: "TBD after release gate",
    status: "planned",
    hypothesis: "A future-memory hook in the first 3 seconds will increase completion without sacrificing story clarity.",
    notes: "Record audience signal only after a human-approved release.",
  });
}

async function ensureSeeded() {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await seedPilot(db);
  return db;
}

export async function getProductionSnapshot() {
  const db = await ensureSeeded();
  const [projectRows, episodeRows, sequenceRows, shotRows, assetRows, jobRows, providerRows, qaRows, rightsRows, approvalRows, releaseRows, audienceRows] = await Promise.all([
    db.select().from(projects).orderBy(desc(projects.updatedAt)),
    db.select().from(episodes).orderBy(asc(episodes.episodeNumber)),
    db.select().from(sequences).orderBy(asc(sequences.orderIndex)),
    db.select().from(shots).orderBy(asc(shots.shotOrder)),
    db.select().from(assets).orderBy(desc(assets.updatedAt)),
    db.select().from(generationJobs).orderBy(desc(generationJobs.createdAt)).limit(20),
    db.select().from(providerRegistry).orderBy(asc(providerRegistry.name)),
    db.select().from(qaReviews).orderBy(desc(qaReviews.createdAt)),
    db.select().from(rightsRecords).orderBy(desc(rightsRecords.createdAt)),
    db.select().from(approvals).orderBy(asc(approvals.id)),
    db.select().from(releasePackages),
    db.select().from(audiencePosts).orderBy(desc(audiencePosts.createdAt)),
  ]);
  return { projects: projectRows, episodes: episodeRows, sequences: sequenceRows, shots: shotRows, assets: assetRows, jobs: jobRows, providers: providerRows, qaReviews: qaRows, rightsRecords: rightsRows, approvals: approvalRows, releasePackages: releaseRows, audiencePosts: audienceRows };
}

export async function createProject(input: InsertProject) {
  const db = await ensureSeeded();
  const result = await db.insert(projects).values(input);
  return { id: insertedId(result) };
}
export async function updateProject(id: number, input: Partial<InsertProject>) { const db = await ensureSeeded(); await db.update(projects).set(input).where(eq(projects.id, id)); return { id }; }
export async function deleteProject(id: number) { const db = await ensureSeeded(); await db.delete(projects).where(eq(projects.id, id)); return { id }; }
export async function createEpisode(input: InsertEpisode) { const db = await ensureSeeded(); const result = await db.insert(episodes).values(input); return { id: insertedId(result) }; }
export async function updateEpisode(id: number, input: Partial<InsertEpisode>) { const db = await ensureSeeded(); await db.update(episodes).set(input).where(eq(episodes.id, id)); return { id }; }
export async function deleteEpisode(id: number) { const db = await ensureSeeded(); await db.delete(episodes).where(eq(episodes.id, id)); return { id }; }
export async function createShot(input: InsertShot) { const db = await ensureSeeded(); const result = await db.insert(shots).values(input); return { id: insertedId(result) }; }
export async function updateShot(id: number, input: Partial<InsertShot>) { const db = await ensureSeeded(); await db.update(shots).set(input).where(eq(shots.id, id)); return { id }; }
export async function deleteShot(id: number) { const db = await ensureSeeded(); await db.delete(shots).where(eq(shots.id, id)); return { id }; }
export async function createAsset(input: InsertAsset) { const db = await ensureSeeded(); const result = await db.insert(assets).values(input); return { id: insertedId(result) }; }
export async function updateAsset(id: number, input: Partial<InsertAsset>) { const db = await ensureSeeded(); await db.update(assets).set(input).where(eq(assets.id, id)); return { id }; }
export async function deleteAsset(id: number) { const db = await ensureSeeded(); await db.delete(assets).where(eq(assets.id, id)); return { id }; }

export async function updateShotStatus(id: number, nextStatus: string, reviewNotes?: string) {
  const db = await ensureSeeded();
  const current = await db.select({ status: shots.status }).from(shots).where(eq(shots.id, id)).limit(1);
  if (!current[0]) throw new Error("Shot not found");
  if (!canTransition(current[0].status, nextStatus)) throw new Error(`Invalid transition: ${current[0].status} → ${nextStatus}`);
  await db.update(shots).set({ status: nextStatus, reviewNotes }).where(eq(shots.id, id));
  return { id, status: nextStatus };
}

export async function createDemoJob(shotId: number, mode: ProviderMode = "mock", idempotencyKey = `shot-${shotId}-${mode}`) {
  const db = await ensureSeeded();
  const current = await db.select().from(shots).where(eq(shots.id, shotId)).limit(1);
  if (!current[0]) throw new Error("Shot not found");
  const existing = await db.select().from(generationJobs).where(eq(generationJobs.shotId, shotId)).orderBy(desc(generationJobs.createdAt)).limit(20);
  const duplicate = existing.find(job => JSON.parse(job.requestJson).idempotencyKey === idempotencyKey);
  if (duplicate) return { id: duplicate.id, status: duplicate.status, demo: duplicate.demo === 1, deduplicated: true };
  const provider = mode === "manual" ? manualImportProvider : mode === "live" ? unverifiedLiveProvider : mockStudioProvider;
  const result = await db.insert(generationJobs).values({ shotId, provider: provider.id, model: mode === "mock" ? "fixture-v1" : mode === "manual" ? "operator-supplied" : "disabled", requestJson: JSON.stringify({ shotId, mode, idempotencyKey, purpose: mode === "mock" ? "fixture queue only" : `${mode} adapter boundary`, prompt: current[0].prompt }), status: mode === "live" ? "blocked_unverified" : mode === "manual" ? "manual_pending" : "queued_demo", demo: mode === "mock" ? 1 : 0 });
  if (["planned", "prompt_ready", "reference_ready"].includes(current[0].status)) await db.update(shots).set({ status: "generation_queued" }).where(eq(shots.id, shotId));
  return { id: insertedId(result), status: mode === "live" ? "blocked_unverified" : mode === "manual" ? "manual_pending" : "queued_demo", mode, demo: mode === "mock", mediaCreated: false };
}

export async function recordApproval(id: number, decision: string, notes?: string) { const db = await ensureSeeded(); await db.update(approvals).set({ decision, notes, decidedAt: new Date() }).where(eq(approvals.id, id)); return { id, decision }; }
export async function recordQa(id: number, decision: string, issues?: string) { const db = await ensureSeeded(); await db.update(qaReviews).set({ decision, issues }).where(eq(qaReviews.id, id)); return { id, decision }; }
export async function createAudiencePost(input: { episodeId: number; platform: string; postDate: string; status: string; hypothesis: string }) { const db = await ensureSeeded(); const result = await db.insert(audiencePosts).values(input); return { id: insertedId(result) }; }
