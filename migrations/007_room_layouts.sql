CREATE TABLE room_layouts (
    project_id varchar NOT NULL REFERENCES projects ON DELETE CASCADE,
    room integer NOT NULL CHECK (room >= 0),
    version integer NOT NULL CHECK (version > 0),
    theme varchar NOT NULL CHECK (theme IN ('warm', 'modern', 'future')),
    seats jsonb NOT NULL CHECK (jsonb_typeof(seats) = 'array' AND jsonb_array_length(seats) <= 4),
    items jsonb NOT NULL CHECK (jsonb_typeof(items) = 'array' AND jsonb_array_length(items) <= 12),
    PRIMARY KEY (project_id, room)
);
