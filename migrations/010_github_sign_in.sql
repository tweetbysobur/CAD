-- A person who joins with GitHub has no password. GitHub's number for an account never changes, its name can.
ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;
ALTER TABLE users ADD COLUMN github_id bigint UNIQUE, ADD COLUMN github_login text;
