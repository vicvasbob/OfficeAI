ALTER TABLE agents
  ADD COLUMN keywords jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(keywords) = 'array' AND jsonb_array_length(keywords) <= 20),
  ADD COLUMN created_at timestamptz NOT NULL DEFAULT now();
CREATE UNIQUE INDEX agent_name_unique ON agents (lower(btrim(name)));
