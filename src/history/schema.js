/**
 * SQLite schema for k6-reporter history
 * Version: 3.0.0 - Added custom_metrics table
 */

export const SCHEMA_VERSION = 3;

export const SCHEMA_SQL = `
-- Schema version tracking
CREATE TABLE IF NOT EXISTS schema_version (
  version INTEGER PRIMARY KEY,
  applied_at INTEGER NOT NULL
);

-- Test runs table
CREATE TABLE IF NOT EXISTS test_runs (
  id TEXT PRIMARY KEY,
  project_name TEXT NOT NULL,
  test_name TEXT NOT NULL,
  environment TEXT DEFAULT 'unknown',

  -- Timestamps
  started_at INTEGER NOT NULL,
  completed_at INTEGER NOT NULL,
  duration_seconds REAL NOT NULL,

  -- Git metadata
  git_commit TEXT,
  git_branch TEXT,
  git_tag TEXT,

  -- CI/CD metadata
  build_number TEXT,
  ci_system TEXT,

  -- Overall status
  status TEXT NOT NULL,
  performance_grade TEXT,
  overall_score REAL,

  -- Test config
  vus_max INTEGER,

  -- Metadata
  k6_version TEXT,
  reporter_version TEXT,
  notes TEXT,

  created_at INTEGER DEFAULT (strftime('%s', 'now') * 1000)
);

-- Metrics table
CREATE TABLE IF NOT EXISTS metrics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  test_run_id TEXT NOT NULL,

  -- Request metrics
  total_requests INTEGER,
  request_rate REAL,
  data_received INTEGER,
  data_sent INTEGER,

  -- Response time metrics
  avg_response_time REAL,
  min_response_time REAL,
  max_response_time REAL,
  p50_response_time REAL,
  p90_response_time REAL,
  p95_response_time REAL,
  p99_response_time REAL,

  -- Error metrics
  error_rate REAL,
  error_count INTEGER,

  -- Check metrics
  checks_total INTEGER,
  checks_passed INTEGER,
  checks_failed INTEGER,
  checks_pass_rate REAL,

  -- Threshold metrics
  thresholds_total INTEGER,
  thresholds_passed INTEGER,
  thresholds_failed INTEGER,

  FOREIGN KEY (test_run_id) REFERENCES test_runs(id) ON DELETE CASCADE
);

-- URL Metrics table (for per-URL performance tracking)
CREATE TABLE IF NOT EXISTS url_metrics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  test_run_id TEXT NOT NULL,

  -- URL identification
  url TEXT NOT NULL,
  name TEXT,
  method TEXT DEFAULT 'GET',

  -- Request metrics
  total_requests INTEGER NOT NULL,

  -- Response time metrics (in milliseconds)
  avg_response_time REAL,
  min_response_time REAL,
  max_response_time REAL,
  p50_response_time REAL,
  p75_response_time REAL,
  p90_response_time REAL,
  p95_response_time REAL,
  p99_response_time REAL,

  -- Error metrics
  error_4xx_count INTEGER DEFAULT 0,
  error_5xx_count INTEGER DEFAULT 0,
  total_errors INTEGER DEFAULT 0,
  error_rate REAL DEFAULT 0,

  -- Status codes (JSON string: {"200": 50, "404": 3, ...})
  status_codes TEXT,

  FOREIGN KEY (test_run_id) REFERENCES test_runs(id) ON DELETE CASCADE
);

-- Custom Metrics table (for user-defined Counter, Rate, Gauge, Trend metrics)
CREATE TABLE IF NOT EXISTS custom_metrics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  test_run_id TEXT NOT NULL,

  -- Metric identification
  metric_name TEXT NOT NULL,
  metric_type TEXT NOT NULL, -- 'counter', 'rate', 'gauge', 'trend'

  -- Counter metrics (count, rate)
  count INTEGER,
  rate REAL,

  -- Rate metrics (rate, passes, fails)
  passes INTEGER,
  fails INTEGER,
  rate_value REAL,

  -- Gauge metrics (value, min, max)
  gauge_value REAL,
  gauge_min REAL,
  gauge_max REAL,

  -- Trend metrics (avg, min, max, med, p90, p95, p99)
  avg REAL,
  min REAL,
  max REAL,
  med REAL,
  p50 REAL,
  p75 REAL,
  p90 REAL,
  p95 REAL,
  p99 REAL,

  FOREIGN KEY (test_run_id) REFERENCES test_runs(id) ON DELETE CASCADE
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_test_runs_project_env
  ON test_runs(project_name, environment);

CREATE INDEX IF NOT EXISTS idx_test_runs_started_at
  ON test_runs(started_at DESC);

CREATE INDEX IF NOT EXISTS idx_test_runs_git_commit
  ON test_runs(git_commit);

CREATE INDEX IF NOT EXISTS idx_metrics_test_run
  ON metrics(test_run_id);

CREATE INDEX IF NOT EXISTS idx_url_metrics_test_run
  ON url_metrics(test_run_id);

CREATE INDEX IF NOT EXISTS idx_url_metrics_p95
  ON url_metrics(test_run_id, p95_response_time DESC);

CREATE INDEX IF NOT EXISTS idx_url_metrics_errors_4xx
  ON url_metrics(test_run_id, error_4xx_count DESC);

CREATE INDEX IF NOT EXISTS idx_url_metrics_errors_5xx
  ON url_metrics(test_run_id, error_5xx_count DESC);

CREATE INDEX IF NOT EXISTS idx_custom_metrics_test_run
  ON custom_metrics(test_run_id);

CREATE INDEX IF NOT EXISTS idx_custom_metrics_name_type
  ON custom_metrics(test_run_id, metric_name, metric_type);

-- Insert initial schema version
INSERT OR IGNORE INTO schema_version (version, applied_at)
VALUES (1, strftime('%s', 'now') * 1000);
`;

export const MIGRATIONS = {
  // Version 2: Add URL metrics table
  2: `
    -- URL Metrics table (for per-URL performance tracking)
    CREATE TABLE IF NOT EXISTS url_metrics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      test_run_id TEXT NOT NULL,

      -- URL identification
      url TEXT NOT NULL,
      name TEXT,
      method TEXT DEFAULT 'GET',

      -- Request metrics
      total_requests INTEGER NOT NULL,

      -- Response time metrics (in milliseconds)
      avg_response_time REAL,
      min_response_time REAL,
      max_response_time REAL,
      p50_response_time REAL,
      p75_response_time REAL,
      p90_response_time REAL,
      p95_response_time REAL,
      p99_response_time REAL,

      -- Error metrics
      error_4xx_count INTEGER DEFAULT 0,
      error_5xx_count INTEGER DEFAULT 0,
      total_errors INTEGER DEFAULT 0,
      error_rate REAL DEFAULT 0,

      -- Status codes (JSON string: {"200": 50, "404": 3, ...})
      status_codes TEXT,

      FOREIGN KEY (test_run_id) REFERENCES test_runs(id) ON DELETE CASCADE
    );

    -- Indexes for URL metrics
    CREATE INDEX IF NOT EXISTS idx_url_metrics_test_run
      ON url_metrics(test_run_id);

    CREATE INDEX IF NOT EXISTS idx_url_metrics_p95
      ON url_metrics(test_run_id, p95_response_time DESC);

    CREATE INDEX IF NOT EXISTS idx_url_metrics_errors_4xx
      ON url_metrics(test_run_id, error_4xx_count DESC);

    CREATE INDEX IF NOT EXISTS idx_url_metrics_errors_5xx
      ON url_metrics(test_run_id, error_5xx_count DESC);
  `,

  // Version 3: Add custom metrics table
  3: `
    -- Custom Metrics table (for user-defined Counter, Rate, Gauge, Trend metrics)
    CREATE TABLE IF NOT EXISTS custom_metrics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      test_run_id TEXT NOT NULL,

      -- Metric identification
      metric_name TEXT NOT NULL,
      metric_type TEXT NOT NULL, -- 'counter', 'rate', 'gauge', 'trend'

      -- Counter metrics (count, rate)
      count INTEGER,
      rate REAL,

      -- Rate metrics (rate, passes, fails)
      passes INTEGER,
      fails INTEGER,
      rate_value REAL,

      -- Gauge metrics (value, min, max)
      gauge_value REAL,
      gauge_min REAL,
      gauge_max REAL,

      -- Trend metrics (avg, min, max, med, p90, p95, p99)
      avg REAL,
      min REAL,
      max REAL,
      med REAL,
      p50 REAL,
      p75 REAL,
      p90 REAL,
      p95 REAL,
      p99 REAL,

      FOREIGN KEY (test_run_id) REFERENCES test_runs(id) ON DELETE CASCADE
    );

    -- Indexes for custom metrics
    CREATE INDEX IF NOT EXISTS idx_custom_metrics_test_run
      ON custom_metrics(test_run_id);

    CREATE INDEX IF NOT EXISTS idx_custom_metrics_name_type
      ON custom_metrics(test_run_id, metric_name, metric_type);
  `
};
