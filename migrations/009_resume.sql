-- How often a run was picked up again after CAD restarted.
ALTER TABLE runs ADD COLUMN resumes int NOT NULL DEFAULT 0;
