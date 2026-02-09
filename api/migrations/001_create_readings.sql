CREATE TABLE IF NOT EXISTS readings (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  question TEXT NOT NULL,
  spread_type TEXT NOT NULL,
  cards_dropped TEXT NOT NULL,
  interpretation TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS readings_user_id_created_at_idx
  ON readings (user_id, created_at DESC);
