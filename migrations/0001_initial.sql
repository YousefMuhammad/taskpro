CREATE TABLE IF NOT EXISTS tasks (
  client_id TEXT NOT NULL,
  id TEXT NOT NULL,
  title TEXT NOT NULL,
  due_at TEXT,
  task_json TEXT NOT NULL,
  sent_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (client_id, id)
);
CREATE INDEX IF NOT EXISTS idx_tasks_due ON tasks (due_at, sent_at);
CREATE TABLE IF NOT EXISTS subscriptions (
  client_id TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  subscription_json TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (client_id, endpoint)
);
