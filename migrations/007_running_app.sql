-- A person's workspace runs one app at a time, so only one project may link to it.
-- The command that started an app is kept, so it can be started again.
ALTER TABLE projects ADD COLUMN start_command text;
UPDATE projects p SET app_url = NULL WHERE app_url IS NOT NULL AND p.id <> (
  SELECT q.id FROM projects q LEFT JOIN project_pictures x ON x.project_id = q.id WHERE q.user_id = p.user_id AND q.app_url IS NOT NULL ORDER BY x.taken_at DESC NULLS LAST, q.created_at DESC LIMIT 1);
