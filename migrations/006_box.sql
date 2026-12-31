-- Where a reading came from. GitHub and Box each show their own last result.
ALTER TABLE learnings ADD COLUMN source text NOT NULL DEFAULT 'github' CHECK (source IN ('github','box'));
