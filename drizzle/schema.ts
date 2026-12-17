import { int, mysqlTable, text, timestamp, varchar, index, uniqueIndex } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  teamRole: varchar("teamRole", { length: 64 }),
  role: varchar("role", { length: 32 }).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const projects = mysqlTable("projects", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 180 }).notNull(),
  slug: varchar("slug", { length: 180 }).notNull(),
  logline: text("logline").notNull(),
  format: varchar("format", { length: 80 }).notNull(),
  audience: varchar("audience", { length: 180 }).notNull(),
  status: varchar("status", { length: 48 }).notNull().default("idea"),
  seasonPlan: varchar("seasonPlan", { length: 120 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("projects_slug_idx").on(table.slug)]);

export const episodes = mysqlTable("episodes", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull().references(() => projects.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 180 }).notNull(),
  episodeNumber: int("episodeNumber").notNull(),
  runtimeSeconds: int("runtimeSeconds").notNull().default(60),
  synopsis: text("synopsis").notNull(),
  scriptVersion: varchar("scriptVersion", { length: 60 }).notNull().default("script-v0.1"),
  status: varchar("status", { length: 48 }).notNull().default("development"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [index("episodes_project_idx").on(table.projectId)]);

export const sequences = mysqlTable("sequences", {
  id: int("id").autoincrement().primaryKey(),
  episodeId: int("episodeId").notNull().references(() => episodes.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 180 }).notNull(),
  orderIndex: int("orderIndex").notNull(),
  purpose: text("purpose").notNull(),
  location: varchar("location", { length: 160 }).notNull(),
  continuityNote: text("continuityNote"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("sequences_episode_idx").on(table.episodeId)]);

export const shots = mysqlTable("shots", {
  id: int("id").autoincrement().primaryKey(),
  episodeId: int("episodeId").notNull().references(() => episodes.id, { onDelete: "cascade" }),
  sequenceId: int("sequenceId").references(() => sequences.id, { onDelete: "set null" }),
  shotCode: varchar("shotCode", { length: 30 }).notNull(),
  shotOrder: int("shotOrder").notNull(),
  durationSeconds: int("durationSeconds").notNull().default(5),
  shotType: varchar("shotType", { length: 80 }).notNull(),
  cameraMotion: varchar("cameraMotion", { length: 120 }).notNull(),
  action: text("action").notNull(),
  dialogue: text("dialogue"),
  visualMode: varchar("visualMode", { length: 80 }).notNull().default("illustrated still + camera motion"),
  prompt: text("prompt"),
  providerPreference: varchar("providerPreference", { length: 100 }).notNull().default("mock-studio"),
  status: varchar("status", { length: 48 }).notNull().default("planned"),
  selectedAssetId: int("selectedAssetId"),
  reviewNotes: text("reviewNotes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [index("shots_episode_idx").on(table.episodeId), uniqueIndex("shots_episode_code_idx").on(table.episodeId, table.shotCode)]);

export const assets = mysqlTable("assets", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull().references(() => projects.id, { onDelete: "cascade" }),
  episodeId: int("episodeId").references(() => episodes.id, { onDelete: "set null" }),
  name: varchar("name", { length: 180 }).notNull(),
  type: varchar("type", { length: 60 }).notNull(),
  version: varchar("version", { length: 40 }).notNull().default("v1"),
  source: varchar("source", { length: 120 }).notNull(),
  provider: varchar("provider", { length: 120 }),
  model: varchar("model", { length: 120 }),
  promptHash: varchar("promptHash", { length: 120 }),
  provenanceStatus: varchar("provenanceStatus", { length: 48 }).notNull().default("recorded"),
  rightsStatus: varchar("rightsStatus", { length: 48 }).notNull().default("review_required"),
  reviewStatus: varchar("reviewStatus", { length: 48 }).notNull().default("briefed"),
  storageKey: varchar("storageKey", { length: 255 }),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [index("assets_project_idx").on(table.projectId), index("assets_episode_idx").on(table.episodeId)]);

export const generationJobs = mysqlTable("generationJobs", {
  id: int("id").autoincrement().primaryKey(),
  shotId: int("shotId").notNull().references(() => shots.id, { onDelete: "cascade" }),
  provider: varchar("provider", { length: 120 }).notNull(),
  model: varchar("model", { length: 120 }).notNull(),
  requestJson: text("requestJson").notNull(),
  status: varchar("status", { length: 48 }).notNull().default("queued_demo"),
  attempts: int("attempts").notNull().default(0),
  errorMessage: text("errorMessage"),
  demo: int("demo").notNull().default(1),
  startedAt: timestamp("startedAt"),
  finishedAt: timestamp("finishedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("jobs_shot_idx").on(table.shotId)]);

export const providerRegistry = mysqlTable("providerRegistry", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  capability: varchar("capability", { length: 120 }).notNull(),
  accessStatus: varchar("accessStatus", { length: 48 }).notNull(),
  pricingStatus: varchar("pricingStatus", { length: 48 }).notNull(),
  rightsStatus: varchar("rightsStatus", { length: 48 }).notNull(),
  notes: text("notes").notNull(),
  lastChecked: varchar("lastChecked", { length: 40 }).notNull(),
}, (table) => [uniqueIndex("provider_name_idx").on(table.name)]);

export const qaReviews = mysqlTable("qaReviews", {
  id: int("id").autoincrement().primaryKey(),
  episodeId: int("episodeId").notNull().references(() => episodes.id, { onDelete: "cascade" }),
  scope: varchar("scope", { length: 80 }).notNull(),
  checklistJson: text("checklistJson").notNull(),
  decision: varchar("decision", { length: 48 }).notNull().default("needs_human"),
  issues: text("issues"),
  reviewer: varchar("reviewer", { length: 120 }).notNull().default("CALYVERNE review desk"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("qa_episode_idx").on(table.episodeId)]);

export const rightsRecords = mysqlTable("rightsRecords", {
  id: int("id").autoincrement().primaryKey(),
  assetId: int("assetId").references(() => assets.id, { onDelete: "set null" }),
  source: varchar("source", { length: 180 }).notNull(),
  license: varchar("license", { length: 180 }).notNull(),
  commercialUse: varchar("commercialUse", { length: 60 }).notNull().default("review_required"),
  evidence: text("evidence"),
  status: varchar("status", { length: 48 }).notNull().default("review_required"),
  attribution: text("attribution"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("rights_asset_idx").on(table.assetId)]);

export const approvals = mysqlTable("approvals", {
  id: int("id").autoincrement().primaryKey(),
  episodeId: int("episodeId").notNull().references(() => episodes.id, { onDelete: "cascade" }),
  gate: varchar("gate", { length: 80 }).notNull(),
  decision: varchar("decision", { length: 48 }).notNull().default("pending"),
  reviewer: varchar("reviewer", { length: 120 }).notNull().default("Human review required"),
  notes: text("notes"),
  decidedAt: timestamp("decidedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("approvals_episode_idx").on(table.episodeId)]);

export const releasePackages = mysqlTable("releasePackages", {
  id: int("id").autoincrement().primaryKey(),
  episodeId: int("episodeId").notNull().references(() => episodes.id, { onDelete: "cascade" }),
  masterStatus: varchar("masterStatus", { length: 48 }).notNull().default("blocked"),
  thumbnailStatus: varchar("thumbnailStatus", { length: 48 }).notNull().default("missing"),
  captionsStatus: varchar("captionsStatus", { length: 48 }).notNull().default("missing"),
  creditsStatus: varchar("creditsStatus", { length: 48 }).notNull().default("missing"),
  disclosureStatus: varchar("disclosureStatus", { length: 48 }).notNull().default("required"),
  platformChecklistJson: text("platformChecklistJson").notNull(),
  releaseStatus: varchar("releaseStatus", { length: 48 }).notNull().default("human_gate"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("release_episode_idx").on(table.episodeId)]);

export const audiencePosts = mysqlTable("audiencePosts", {
  id: int("id").autoincrement().primaryKey(),
  episodeId: int("episodeId").notNull().references(() => episodes.id, { onDelete: "cascade" }),
  platform: varchar("platform", { length: 80 }).notNull(),
  postDate: varchar("postDate", { length: 32 }).notNull(),
  status: varchar("status", { length: 48 }).notNull().default("planned"),
  hypothesis: text("hypothesis").notNull(),
  views: int("views").notNull().default(0),
  retention: int("retention").notNull().default(0),
  ctr: int("ctr").notNull().default(0),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("audience_episode_idx").on(table.episodeId)]);

export type Project = typeof projects.$inferSelect;
export type User = typeof users.$inferSelect;
export type Episode = typeof episodes.$inferSelect;
export type Sequence = typeof sequences.$inferSelect;
export type Shot = typeof shots.$inferSelect;
export type Asset = typeof assets.$inferSelect;
export type GenerationJob = typeof generationJobs.$inferSelect;
export type Provider = typeof providerRegistry.$inferSelect;
export type QaReview = typeof qaReviews.$inferSelect;
export type RightsRecord = typeof rightsRecords.$inferSelect;
export type Approval = typeof approvals.$inferSelect;
export type ReleasePackage = typeof releasePackages.$inferSelect;
export type AudiencePost = typeof audiencePosts.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type InsertProject = typeof projects.$inferInsert;
export type InsertEpisode = typeof episodes.$inferInsert;
export type InsertShot = typeof shots.$inferInsert;
export type InsertAsset = typeof assets.$inferInsert;
