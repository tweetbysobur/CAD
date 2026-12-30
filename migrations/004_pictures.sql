-- What the built app looks like. One picture for each screen size, replaced at each check.
CREATE TABLE project_pictures (
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  project_id uuid NOT NULL,
  screen text NOT NULL CHECK (screen IN ('phone', 'wide')),
  jpeg text NOT NULL,
  taken_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, screen),
  FOREIGN KEY (project_id, user_id) REFERENCES projects (id, user_id) ON DELETE CASCADE
);
