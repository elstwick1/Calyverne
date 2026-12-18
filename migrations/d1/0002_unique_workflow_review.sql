-- A workflow may receive one terminal human decision only. NULL run IDs remain
-- allowed for future project-level approvals that are not bound to a workflow.
CREATE UNIQUE INDEX IF NOT EXISTS release_approvals_run_idx
  ON release_approvals(run_id)
  WHERE run_id IS NOT NULL;
