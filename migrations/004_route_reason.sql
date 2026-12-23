ALTER TABLE tasks
  ADD COLUMN route_reason text,
  ADD CONSTRAINT route_reason_root CHECK (
    route_reason IS NULL
    OR (parent_id IS NULL AND char_length(route_reason) BETWEEN 8 AND 300)
  );
