import { WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep } from "cloudflare:workers";
import { api } from "./app";
import { executePipelineGraph } from "./graph";
import type { PipelineParams } from "./types";
import type { WorkerEnv } from "./auth";

export default {
  fetch(request: Request, env: WorkerEnv, ctx: ExecutionContext) {
    return api.fetch(request, env, ctx);
  },
};

export class CalyvernePipeline extends WorkflowEntrypoint<WorkerEnv, PipelineParams> {
  async run(event: WorkflowEvent<PipelineParams>, step: WorkflowStep): Promise<void> {
    const input = event.payload;
    await step.do("mark-running", async () => {
      await this.env.DB.prepare("UPDATE workflow_runs SET status = 'running', attempt = attempt + 1, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?1 AND status = 'queued'").bind(input.runId).run();
      await this.env.DB.prepare("INSERT INTO workflow_events (id, run_id, actor_clerk_user_id, event_type, safe_payload_json) VALUES (?1, ?2, ?3, 'running', '{}')").bind(crypto.randomUUID(), input.runId, input.actorId).run();
    });

    let graphResult: { status: string; errorCode: string | null };
    try {
      graphResult = await step.do(
      "langgraph-policy-and-review-routing",
      { retries: { limit: 3, delay: "2 seconds", backoff: "exponential" }, timeout: "30 seconds" },
      async () => {
        const state = await executePipelineGraph(input);
        const status = state.status === "failed" ? "failed" : "waiting_for_review";
        const errorCode = state.errorCode ?? null;
        await this.env.DB.prepare("UPDATE workflow_runs SET status = ?1, graph_state_json = ?2, error_code = ?3, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?4")
          .bind(status, JSON.stringify(state), errorCode, input.runId).run();
        await this.env.DB.prepare("INSERT INTO workflow_events (id, run_id, actor_clerk_user_id, event_type, safe_payload_json) VALUES (?1, ?2, ?3, ?4, ?5)")
          .bind(crypto.randomUUID(), input.runId, input.actorId, status, JSON.stringify({ action: input.action, rightsApproved: input.rightsApproved, reviewRequired: state.reviewRequired, errorCode })).run();
        return { status, errorCode };
      },
      );
    } catch {
      await step.do("persist-retry-exhausted-failure", async () => {
        await this.env.DB.prepare("UPDATE workflow_runs SET status = 'failed', error_code = 'WORKFLOW_STEP_FAILED', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?1 AND status = 'running'").bind(input.runId).run();
        await this.env.DB.prepare("INSERT INTO workflow_events (id, run_id, actor_clerk_user_id, event_type, safe_payload_json) VALUES (?1, ?2, ?3, 'failed', ?4)")
          .bind(crypto.randomUUID(), input.runId, input.actorId, JSON.stringify({ code: "WORKFLOW_STEP_FAILED", retriesExhausted: true })).run();
      });
      return;
    }

    if (graphResult.status !== "waiting_for_review") return;
    const review = await step.waitForEvent("human-review-gate", { type: "review", timeout: "30 days" });
    const payload = review.payload as { decision?: unknown; actorId?: unknown };
    const finalStatus = payload.decision === "approved" ? "succeeded" : "failed";
    const safeDecision = payload.decision === "approved" ? "approved" : "rejected";
    await step.do("persist-human-review-decision", async () => {
      await this.env.DB.prepare("UPDATE workflow_runs SET status = ?1, error_code = ?2, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?3 AND status = 'waiting_for_review'").bind(finalStatus, finalStatus === "failed" ? "HUMAN_REJECTED" : null, input.runId).run();
      await this.env.DB.prepare("INSERT INTO workflow_events (id, run_id, actor_clerk_user_id, event_type, safe_payload_json) VALUES (?1, ?2, ?3, 'human_review', ?4)")
        .bind(crypto.randomUUID(), input.runId, typeof payload.actorId === "string" ? payload.actorId : null, JSON.stringify({ decision: safeDecision, autoPublish: false })).run();
    });
  }
}
