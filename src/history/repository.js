import { v4 as uuidv4 } from 'uuid';

/**
 * Repository pattern for test run data access
 * Handles all CRUD operations for test runs and metrics
 */
export class TestRunRepository {
  constructor(db) {
    this.db = db;
  }

  /**
   * Save a complete test run with metrics
   */
  saveTestRun(testRunData, metricsData, urlMetricsData = null, customMetricsData = null) {
    // Generate UUID if not provided
    if (!testRunData.id) {
      testRunData.id = uuidv4();
    }

    const insertRun = this.db.prepare(`
      INSERT INTO test_runs (
        id, project_name, test_name, environment,
        started_at, completed_at, duration_seconds,
        git_commit, git_branch, git_tag,
        build_number, ci_system,
        status, performance_grade, overall_score,
        vus_max, k6_version, reporter_version, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertMetrics = this.db.prepare(`
      INSERT INTO metrics (
        test_run_id, total_requests, request_rate,
        data_received, data_sent,
        avg_response_time, min_response_time, max_response_time,
        p50_response_time, p90_response_time, p95_response_time, p99_response_time,
        error_rate, error_count,
        checks_total, checks_passed, checks_failed, checks_pass_rate,
        thresholds_total, thresholds_passed, thresholds_failed
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertUrlMetric = this.db.prepare(`
      INSERT INTO url_metrics (
        test_run_id, url, name, method, total_requests,
        avg_response_time, min_response_time, max_response_time,
        p50_response_time, p75_response_time, p90_response_time, p95_response_time, p99_response_time,
        error_4xx_count, error_5xx_count, total_errors, error_rate,
        status_codes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertCustomMetric = this.db.prepare(`
      INSERT INTO custom_metrics (
        test_run_id, metric_name, metric_type,
        count, rate,
        passes, fails, rate_value,
        gauge_value, gauge_min, gauge_max,
        avg, min, max, med, p50, p75, p90, p95, p99
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // Use transaction for atomicity
    const saveAll = this.db.transaction((runData, metricsData, urlMetrics, customMetrics) => {
      insertRun.run(
        runData.id,
        runData.project_name,
        runData.test_name,
        runData.environment,
        runData.started_at,
        runData.completed_at,
        runData.duration_seconds,
        runData.git_commit,
        runData.git_branch,
        runData.git_tag,
        runData.build_number,
        runData.ci_system,
        runData.status,
        runData.performance_grade,
        runData.overall_score,
        runData.vus_max,
        runData.k6_version,
        runData.reporter_version,
        runData.notes
      );

      insertMetrics.run(
        runData.id,
        metricsData.total_requests,
        metricsData.request_rate,
        metricsData.data_received,
        metricsData.data_sent,
        metricsData.avg_response_time,
        metricsData.min_response_time,
        metricsData.max_response_time,
        metricsData.p50_response_time,
        metricsData.p90_response_time,
        metricsData.p95_response_time,
        metricsData.p99_response_time,
        metricsData.error_rate,
        metricsData.error_count,
        metricsData.checks_total,
        metricsData.checks_passed,
        metricsData.checks_failed,
        metricsData.checks_pass_rate,
        metricsData.thresholds_total,
        metricsData.thresholds_passed,
        metricsData.thresholds_failed
      );

      // Save URL metrics if provided
      if (urlMetrics && Array.isArray(urlMetrics)) {
        urlMetrics.forEach(urlMetric => {
          insertUrlMetric.run(
            runData.id,
            urlMetric.url,
            urlMetric.name,
            urlMetric.method,
            urlMetric.totalRequests,
            urlMetric.responseTime?.avg,
            urlMetric.responseTime?.min,
            urlMetric.responseTime?.max,
            urlMetric.responseTime?.p50,
            urlMetric.responseTime?.p75,
            urlMetric.responseTime?.p90,
            urlMetric.responseTime?.p95,
            urlMetric.responseTime?.p99,
            urlMetric.errors?.['4xx'],
            urlMetric.errors?.['5xx'],
            urlMetric.errors?.total,
            urlMetric.errors?.rate,
            JSON.stringify(urlMetric.statuses || {})
          );
        });
      }

      // Save custom metrics if provided
      if (customMetrics && Array.isArray(customMetrics)) {
        customMetrics.forEach(customMetric => {
          insertCustomMetric.run(
            runData.id,
            customMetric.metric_name,
            customMetric.metric_type,
            customMetric.count || null,
            customMetric.rate || null,
            customMetric.passes || null,
            customMetric.fails || null,
            customMetric.rate_value || null,
            customMetric.gauge_value || null,
            customMetric.gauge_min || null,
            customMetric.gauge_max || null,
            customMetric.avg || null,
            customMetric.min || null,
            customMetric.max || null,
            customMetric.med || null,
            customMetric.p50 || null,
            customMetric.p75 || null,
            customMetric.p90 || null,
            customMetric.p95 || null,
            customMetric.p99 || null
          );
        });
      }
    });

    saveAll(testRunData, metricsData, urlMetricsData, customMetricsData);

    return testRunData.id;
  }

  /**
   * Get test runs for a project
   */
  getTestRuns(projectName, options = {}) {
    const {
      environment = null,
      limit = 50,
      offset = 0
    } = options;

    let query = `
      SELECT
        r.*,
        m.total_requests, m.request_rate,
        m.data_received, m.data_sent,
        m.avg_response_time, m.min_response_time, m.max_response_time,
        m.p50_response_time, m.p90_response_time, m.p95_response_time, m.p99_response_time,
        m.error_rate, m.error_count,
        m.checks_total, m.checks_passed, m.checks_failed, m.checks_pass_rate,
        m.thresholds_total, m.thresholds_passed, m.thresholds_failed
      FROM test_runs r
      LEFT JOIN metrics m ON r.id = m.test_run_id
    `;

    const params = [];

    // Handle '*' as wildcard for all projects
    if (projectName && projectName !== '*') {
      query += ` WHERE r.project_name = ?`;
      params.push(projectName);

      if (environment) {
        query += ` AND r.environment = ?`;
        params.push(environment);
      }
    } else {
      // For '*' or null, show all projects
      if (environment) {
        query += ` WHERE r.environment = ?`;
        params.push(environment);
      }
    }

    query += ` ORDER BY r.started_at DESC LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    return this.db.prepare(query).all(...params);
  }

  /**
   * Get trend data for a specific metric
   */
  getTrendData(projectName, metricName, options = {}) {
    const {
      days = 30,
      environment = null,
      limit = 100
    } = options;

    const cutoffDate = Date.now() - (days * 24 * 60 * 60 * 1000);

    let query = `
      SELECT
        r.started_at,
        r.git_commit,
        r.environment,
        r.build_number,
        m.${metricName}
      FROM test_runs r
      JOIN metrics m ON r.id = m.test_run_id
      WHERE r.project_name = ?
        AND r.started_at >= ?
    `;

    const params = [projectName, cutoffDate];

    if (environment) {
      query += ` AND r.environment = ?`;
      params.push(environment);
    }

    query += ` ORDER BY r.started_at ASC LIMIT ?`;
    params.push(limit);

    return this.db.prepare(query).all(...params);
  }

  /**
   * Get a single test run by ID
   */
  getTestRunById(runId) {
    const query = `
      SELECT r.*, m.*
      FROM test_runs r
      LEFT JOIN metrics m ON r.id = m.test_run_id
      WHERE r.id = ?
    `;

    return this.db.prepare(query).get(runId);
  }

  /**
   * Compare two test runs
   */
  compareRuns(runId1, runId2) {
    const run1 = this.getTestRunById(runId1);
    const run2 = this.getTestRunById(runId2);

    if (!run1 || !run2) {
      throw new Error('One or both test runs not found');
    }

    return { run1, run2 };
  }

  /**
   * Delete test runs based on criteria
   */
  deleteTestRuns(criteria = {}) {
    let query = 'DELETE FROM test_runs WHERE 1=1';
    const params = [];

    if (criteria.project) {
      query += ' AND project_name = ?';
      params.push(criteria.project);
    }

    if (criteria.environment) {
      query += ' AND environment = ?';
      params.push(criteria.environment);
    }

    if (criteria.beforeDate) {
      query += ' AND started_at < ?';
      params.push(criteria.beforeDate);
    }

    if (criteria.fromDate && criteria.toDate) {
      query += ' AND started_at BETWEEN ? AND ?';
      params.push(criteria.fromDate, criteria.toDate);
    }

    return this.db.prepare(query).run(...params);
  }

  /**
   * Cleanup old runs (retention policy)
   */
  cleanupOldRuns(projectName, retentionDays = 90) {
    const cutoffDate = Date.now() - (retentionDays * 24 * 60 * 60 * 1000);

    const deleted = this.db.prepare(`
      DELETE FROM test_runs
      WHERE project_name = ?
        AND started_at < ?
    `).run(projectName, cutoffDate);

    return deleted.changes;
  }

  /**
   * Get projects with run counts
   */
  getProjects() {
    return this.db.prepare(`
      SELECT
        project_name,
        COUNT(*) as run_count,
        MAX(started_at) as last_run_at,
        MIN(started_at) as first_run_at
      FROM test_runs
      GROUP BY project_name
      ORDER BY last_run_at DESC
    `).all();
  }

  /**
   * Get URL metrics for a specific test run
   */
  getUrlMetrics(testRunId) {
    return this.db.prepare(`
      SELECT * FROM url_metrics
      WHERE test_run_id = ?
      ORDER BY p95_response_time DESC
    `).all(testRunId);
  }

  /**
   * Get top slowest URLs for a test run
   */
  getSlowestUrls(testRunId, limit = 20) {
    return this.db.prepare(`
      SELECT * FROM url_metrics
      WHERE test_run_id = ?
      ORDER BY p95_response_time DESC
      LIMIT ?
    `).all(testRunId, limit);
  }

  /**
   * Get URLs with 4xx errors for a test run
   */
  getUrlsWith4xxErrors(testRunId, limit = 20) {
    return this.db.prepare(`
      SELECT * FROM url_metrics
      WHERE test_run_id = ?
        AND error_4xx_count > 0
      ORDER BY error_4xx_count DESC
      LIMIT ?
    `).all(testRunId, limit);
  }

  /**
   * Get URLs with 5xx errors for a test run
   */
  getUrlsWith5xxErrors(testRunId, limit = 20) {
    return this.db.prepare(`
      SELECT * FROM url_metrics
      WHERE test_run_id = ?
        AND error_5xx_count > 0
      ORDER BY error_5xx_count DESC
      LIMIT ?
    `).all(testRunId, limit);
  }

  /**
   * Get URL metrics for multiple test runs (for comparison)
   */
  getUrlMetricsForRuns(testRunIds) {
    const placeholders = testRunIds.map(() => '?').join(',');
    const allMetrics = this.db.prepare(`
      SELECT * FROM url_metrics
      WHERE test_run_id IN (${placeholders})
      ORDER BY test_run_id, p95_response_time DESC
    `).all(...testRunIds);

    // Group metrics by test_run_id
    const grouped = {};
    allMetrics.forEach(metric => {
      if (!grouped[metric.test_run_id]) {
        grouped[metric.test_run_id] = [];
      }
      grouped[metric.test_run_id].push(metric);
    });

    return grouped;
  }
}
