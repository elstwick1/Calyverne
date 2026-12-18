import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import type { ProviderMode } from "@shared/production-contract";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  createAsset,
  createAudiencePost,
  createDemoJob,
  createEpisode,
  createProject,
  createShot,
  deleteAsset,
  deleteEpisode,
  deleteProject,
  deleteShot,
  getProductionSnapshot,
  recordApproval,
  recordQa,
  updateAsset,
  updateEpisode,
  updateProject,
  updateShot,
  updateShotStatus,
} from "./db";

const projectInput = z.object({
  title: z.string().min(2).max(180),
  slug: z.string().min(2).max(180).regex(/^[a-z0-9-]+$/),
  logline: z.string().min(5),
  format: z.string().min(2),
  audience: z.string().min(2),
  status: z.string().default("idea"),
  seasonPlan: z.string().optional(),
});
const episodeInput = z.object({
  projectId: z.number().int().positive(),
  title: z.string().min(2),
  episodeNumber: z.number().int().positive(),
  runtimeSeconds: z.number().int().positive().max(3600),
  synopsis: z.string().min(5),
  scriptVersion: z.string().min(1),
  status: z.string().default("development"),
});
const shotInput = z.object({
  episodeId: z.number().int().positive(),
  sequenceId: z.number().int().positive().optional(),
  shotCode: z.string().min(2).max(30),
  shotOrder: z.number().int().positive(),
  durationSeconds: z.number().int().positive().max(600),
  shotType: z.string().min(2),
  cameraMotion: z.string().min(2),
  action: z.string().min(2),
  dialogue: z.string().optional(),
  visualMode: z.string().min(2),
  prompt: z.string().optional(),
  providerPreference: z.string().min(2).default("mock-studio"),
  status: z.string().default("planned"),
});
const assetInput = z.object({
  projectId: z.number().int().positive(),
  episodeId: z.number().int().positive().optional(),
  name: z.string().min(2),
  type: z.string().min(2),
  version: z.string().min(1),
  source: z.string().min(2),
  provider: z.string().optional(),
  model: z.string().optional(),
  promptHash: z.string().optional(),
  provenanceStatus: z.string().default("recorded"),
  rightsStatus: z.string().default("review_required"),
  reviewStatus: z.string().default("briefed"),
  storageKey: z.string().optional(),
  notes: z.string().optional(),
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  production: router({
    snapshot: protectedProcedure.query(() => getProductionSnapshot()),
    createProject: protectedProcedure.input(projectInput).mutation(({ input }) => createProject(input)),
    updateProject: protectedProcedure.input(z.object({ id: z.number().int().positive(), data: projectInput.partial() })).mutation(({ input }) => updateProject(input.id, input.data)),
    deleteProject: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteProject(input.id)),
    createEpisode: protectedProcedure.input(episodeInput).mutation(({ input }) => createEpisode(input)),
    updateEpisode: protectedProcedure.input(z.object({ id: z.number().int().positive(), data: episodeInput.partial() })).mutation(({ input }) => updateEpisode(input.id, input.data)),
    deleteEpisode: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteEpisode(input.id)),
    createShot: protectedProcedure.input(shotInput).mutation(({ input }) => createShot(input)),
    updateShot: protectedProcedure.input(z.object({ id: z.number().int().positive(), data: shotInput.partial() })).mutation(({ input }) => updateShot(input.id, input.data)),
    deleteShot: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteShot(input.id)),
    updateShotStatus: protectedProcedure.input(z.object({ id: z.number().int().positive(), status: z.string(), reviewNotes: z.string().optional() })).mutation(async ({ input }) => {
      try {
        return await updateShotStatus(input.id, input.status, input.reviewNotes);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Shot state transition failed";
        throw new TRPCError({ code: message === "Shot not found" ? "NOT_FOUND" : "BAD_REQUEST", message });
      }
    }),
    createAsset: protectedProcedure.input(assetInput).mutation(({ input }) => createAsset(input)),
    updateAsset: protectedProcedure.input(z.object({ id: z.number().int().positive(), data: assetInput.partial() })).mutation(({ input }) => updateAsset(input.id, input.data)),
    deleteAsset: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteAsset(input.id)),
    queueDemoJob: protectedProcedure.input(z.object({ shotId: z.number().int().positive(), mode: z.enum(["mock", "manual", "live"]).default("mock"), idempotencyKey: z.string().min(8).max(160).optional() })).mutation(({ input }) => createDemoJob(input.shotId, input.mode as ProviderMode, input.idempotencyKey)),
    recordApproval: protectedProcedure.input(z.object({ id: z.number().int().positive(), decision: z.enum(["pending", "approved", "rejected", "blocked"]), notes: z.string().optional() })).mutation(({ input }) => recordApproval(input.id, input.decision, input.notes)),
    recordQa: protectedProcedure.input(z.object({ id: z.number().int().positive(), decision: z.enum(["needs_human", "pass", "fail"]), issues: z.string().optional() })).mutation(({ input }) => recordQa(input.id, input.decision, input.issues)),
    createAudiencePost: protectedProcedure.input(z.object({ episodeId: z.number().int().positive(), platform: z.string().min(2), postDate: z.string().min(2), status: z.string().min(2), hypothesis: z.string().min(5) })).mutation(({ input }) => createAudiencePost(input)),
  }),
});

export type AppRouter = typeof appRouter;
