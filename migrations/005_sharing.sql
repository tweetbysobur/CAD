-- A shared project can be read by anyone with its link. Empty means private.
ALTER TABLE projects ADD COLUMN share_key text UNIQUE;
-- Only repositories GitHub called public when the project was shared may be named on that page.
ALTER TABLE projects ADD COLUMN public_repos jsonb NOT NULL DEFAULT '[]';
