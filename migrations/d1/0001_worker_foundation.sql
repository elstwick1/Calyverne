PRAGMA foreign_keys = ON;

-- Isolated Cloudflare-native schema. This is NOT applied to production and does not
-- mirror/cut over the existing MySQL database. All IDs are opaque strings.
CREATE TABLE IF NOT EXISTS workspaces (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 120),
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS workspace_memberships (
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  clerk_user_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('owner','admin','editor','reviewer','viewer')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY(workspace_id, clerk_user_id)
);
CREATE INDEX IF NOT EXISTS workspace_memberships_user_idx ON workspace_memberships(clerk_user_id, workspace_id);

CREATE TABLE IF NOT EXISTS worker_projects (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 160),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','archived')),
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS worker_projects_workspace_idx ON worker_projects(workspace_id, status);

CREATE TABLE IF NOT EXISTS asset_objects (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES worker_projects(id) ON DELETE CASCADE,
  r2_key TEXT NOT NULL UNIQUE,
  filename TEXT NOT NULL CHECK(length(filename) <= 255),
  mime_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL CHECK(byte_size > 0 AND byte_size <= 20971520),
  sha256 TEXT NOT NULL CHECK(length(sha256) = 64),
  uploaded_by TEXT NOT NULL,
  source_tool TEXT NOT NULL,
  provenance_json TEXT NOT NULL,
  rights_status TEXT NOT NULL CHECK(rights_status IN ('unknown','review_required','approved','restricted')) DEFAULT 'review_required',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS asset_objects_project_idx ON asset_objects(project_id, created_at DESC);

CREATE TABLE IF NOT EXISTS workflow_runs (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES worker_projects(id) ON DELETE CASCADE,
  created_by TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('asset_review','episode_pipeline')),
  status TEXT NOT NULL CHECK(status IN ('queued','running','waiting_for_review','succeeded','failed','cancelled')),
  idempotency_key TEXT NOT NULL,
  input_json TEXT NOT NULL,
  graph_state_json TEXT,
  attempt INTEGER NOT NULL DEFAULT 0 CHECK(attempt BETWEEN 0 AND 5),
  error_code TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(project_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS workflow_runs_project_idx ON workflow_runs(project_id, created_at DESC);

CREATE TABLE IF NOT EXISTS workflow_events (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES workflow_runs(id) ON DELETE CASCADE,
  actor_clerk_user_id TEXT,
  event_type TEXT NOT NULL,
  safe_payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS workflow_events_run_idx ON workflow_events(run_id, created_at);

CREATE TABLE IF NOT EXISTS release_approvals (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES worker_projects(id) ON DELETE CASCADE,
  run_id TEXT REFERENCES workflow_runs(id) ON DELETE SET NULL,
  reviewer_clerk_user_id TEXT NOT NULL,
  decision TEXT NOT NULL CHECK(decision IN ('approved','rejected')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
