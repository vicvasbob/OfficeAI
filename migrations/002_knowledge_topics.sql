ALTER TABLE knowledge ADD COLUMN topic_key varchar;
CREATE INDEX knowledge_topic ON knowledge(topic_key,status) WHERE topic_key IS NOT NULL;
