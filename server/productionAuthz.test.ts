import { describe, expect, it, vi } from "vitest";

vi.mock("./db", () => ({
  getProductionSnapshot: vi.fn(),
  createProject: vi.fn(), updateProject: vi.fn(), deleteProject: vi.fn(),
  createEpisode: vi.fn(), updateEpisode: vi.fn(), deleteEpisode: vi.fn(),
  createShot: vi.fn(), updateShot: vi.fn(), deleteShot: vi.fn(), updateShotStatus: vi.fn(),
  createAsset: vi.fn(), updateAsset: vi.fn(), deleteAsset: vi.fn(), createDemoJob: vi.fn(),
  recordApproval: vi.fn(), recordQa: vi.fn(), createAudiencePost: vi.fn(),
}));

describe("production router authorization", () => {
  it("rejects a production snapshot without an authenticated user", async () => {
    const { appRouter } = await import("./routers");
    const caller = appRouter.createCaller({ user: null, req: {} as never, res: {} as never });
    await expect(caller.production.snapshot()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("rejects an authenticated non-admin before accessing production data", async () => {
    const { appRouter } = await import("./routers");
    const caller = appRouter.createCaller({
      user: {
        id: 42,
        openId: "member-42",
        name: "Team member",
        email: "member@example.test",
        loginMethod: "oauth",
        teamRole: "member",
        role: "user",
        createdAt: new Date(),
        updatedAt: new Date(),
        lastSignedIn: new Date(),
      },
      req: {} as never,
      res: {} as never,
    });
    await expect(caller.production.snapshot()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
