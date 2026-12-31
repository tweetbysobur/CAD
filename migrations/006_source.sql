-- Where a reading came from.
ALTER TABLE learnings ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'github';
