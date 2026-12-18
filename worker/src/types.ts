export interface PipelineParams {
  runId: string;
  projectId: string;
  actorId: string;
  action: "asset_review" | "episode_pipeline";
  rightsApproved: boolean;
}
