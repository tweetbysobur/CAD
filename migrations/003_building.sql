-- The text files CAD wrote, and the rules behind each one. The copy that runs is in the workspace.
CREATE TABLE project_files (
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  project_id uuid NOT NULL,
  path text NOT NULL,
  content text NOT NULL,
  -- Statement and evidence are copied, so the reason stays readable after a rule changes.
  rules jsonb NOT NULL DEFAULT '[]',
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, path),
  FOREIGN KEY (project_id, user_id) REFERENCES projects (id, user_id) ON DELETE CASCADE
);

-- Every command that ran for a project, with its real result.
CREATE TABLE commands (
  id bigserial PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  project_id uuid NOT NULL,
  run_id uuid REFERENCES runs ON DELETE SET NULL,
  purpose text NOT NULL,
  command text NOT NULL,
  -- Empty when the command was cut off or could not run.
  exit_code int,
  output text NOT NULL,
  duration_ms int NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (project_id, user_id) REFERENCES projects (id, user_id) ON DELETE CASCADE
);
CREATE INDEX commands_project ON commands (project_id, id DESC);

ALTER TABLE projects ADD COLUMN app_url text;
