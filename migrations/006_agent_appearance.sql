ALTER TABLE agents
  ADD COLUMN appearance jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(appearance) = 'object');
