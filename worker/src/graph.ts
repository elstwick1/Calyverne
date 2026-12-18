import { tool } from "@langchain/core/tools";
import { RunnableLambda } from "@langchain/core/runnables";
import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { z } from "zod";

export type PipelineStatus = "running" | "waiting_for_review" | "failed";

const PipelineState = Annotation.Root({
  runId: Annotation<string>(),
  projectId: Annotation<string>(),
  actorId: Annotation<string>(),
  action: Annotation<"asset_review" | "episode_pipeline">(),
  rightsApproved: Annotation<boolean>(),
  policyResult: Annotation<string | undefined>(),
  status: Annotation<PipelineStatus>(),
  reviewRequired: Annotation<boolean>(),
  errorCode: Annotation<string | undefined>(),
});

const verifyRightsGate = tool(
  async ({ rightsApproved }: { rightsApproved: boolean }) =>
    rightsApproved ? "rights_gate_passed" : "rights_review_required",
  {
    name: "verify_rights_gate",
    description: "Apply CALYVERNE rights gate before workflow work can proceed.",
    schema: z.object({ rightsApproved: z.boolean() }),
  },
);
const rightsPolicyChain = RunnableLambda.from(async (input: { rightsApproved: boolean }) =>
  verifyRightsGate.invoke(input),
);

// LangGraph controls explicit decision/branch nodes. LangChain tools are executed
// in the actual graph path; durable pause/resume state is owned by Cloudflare Workflows.
export const pipelineGraph = new StateGraph(PipelineState)
  .addNode("rights_check", async state => ({
    policyResult: await rightsPolicyChain.invoke({ rightsApproved: state.rightsApproved }),
  }))
  .addNode("block_rights", async () => ({
    status: "failed" as const,
    errorCode: "RIGHTS_REVIEW_REQUIRED",
    reviewRequired: true,
  }))
  .addNode("queue_human_review", async () => ({
    status: "waiting_for_review" as const,
    reviewRequired: true,
  }))
  .addNode("end_failed", async () => ({ status: "failed" as const }))
  .addNode("route_policy", async () => ({}))
  .addEdge(START, "rights_check")
  .addEdge("rights_check", "route_policy")
  .addConditionalEdges("route_policy", state =>
    state.policyResult === "rights_gate_passed" ? "queue_human_review" : "block_rights",
  )
  .addEdge("queue_human_review", END)
  .addEdge("block_rights", END)
  .addEdge("end_failed", END)
  .compile();

export async function executePipelineGraph(input: {
  runId: string;
  projectId: string;
  actorId: string;
  action: "asset_review" | "episode_pipeline";
  rightsApproved: boolean;
}) {
  const result = await pipelineGraph.invoke({ ...input, status: "running", reviewRequired: false });
  return result;
}

export type PipelineInput = Parameters<typeof executePipelineGraph>[0];
