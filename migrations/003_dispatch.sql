ALTER TABLE tasks
 ADD COLUMN requested_agent_id varchar REFERENCES agents,
 ADD COLUMN interval_hours integer CHECK (interval_hours IN (1,24,168)),
 ADD COLUMN next_run_at timestamptz,
 ADD COLUMN schedule_id varchar REFERENCES tasks,
 ADD CONSTRAINT schedule_root CHECK (
   (parent_id IS NULL OR (requested_agent_id IS NULL AND schedule_id IS NULL AND interval_hours IS NULL))
   AND (next_run_at IS NULL OR interval_hours IS NOT NULL)
   AND (schedule_id IS NULL OR (interval_hours IS NULL AND schedule_id <> id))
 );
CREATE INDEX schedule_due ON tasks(next_run_at) WHERE next_run_at IS NOT NULL;
CREATE INDEX schedule_runs ON tasks(schedule_id,status) WHERE schedule_id IS NOT NULL;
CREATE INDEX agent_history ON tasks(project_id,agent_id,updated_at DESC) WHERE status='completed';
