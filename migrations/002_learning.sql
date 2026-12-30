-- The connected GitHub account belongs to whoever set CAD up, so only the first account may use it.
ALTER TABLE users ADD COLUMN is_owner boolean NOT NULL DEFAULT false;
UPDATE users SET is_owner = true WHERE id = (SELECT id FROM users ORDER BY created_at LIMIT 1);
CREATE UNIQUE INDEX users_one_owner ON users (is_owner) WHERE is_owner;

-- What a learned rule was found by. Learning again updates the same rule.
ALTER TABLE rules ADD COLUMN signal text;
CREATE UNIQUE INDEX rules_signal ON rules (user_id, signal);

-- Learned rules the person removed. They stay removed.
CREATE TABLE dismissed_signals (
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  signal text NOT NULL,
  PRIMARY KEY (user_id, signal)
);

CREATE TABLE learnings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  repos jsonb NOT NULL,
  status text NOT NULL DEFAULT 'running' CHECK (status IN ('running','done','failed')),
  step text NOT NULL DEFAULT '',
  notes jsonb NOT NULL DEFAULT '[]',
  found int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
CREATE UNIQUE INDEX learnings_one_active ON learnings (user_id) WHERE status = 'running';
