import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

// Get version from package.json
let reporterVersion = 'v1.0.0-beta';
try {
  // Try to find package.json from various possible locations
  const possiblePaths = [
    path.resolve(process.cwd(), 'package.json'),
    path.resolve(process.cwd(), '../package.json'),
    path.resolve(process.cwd(), '../../package.json'),
  ];

  for (const packageJsonPath of possiblePaths) {
    if (fs.existsSync(packageJsonPath)) {
      const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
      if (packageJson.name === 'k6-insight-reporter') {
        reporterVersion = packageJson.version;
        break;
      }
    }
  }
} catch (error) {
  // Use default version if can't read package.json
}

/**
 * Extract test run data from k6 summary
 */
export function extractTestRunData(k6Data, options = {}) {
  const now = Date.now();
  const duration = k6Data.state?.testRunDurationMs || 0;

  return {
    project_name: options.project || 'default',
    test_name: options.title || 'k6 Test',
    environment: options.environment || 'unknown',

    started_at: now - duration,
    completed_at: now,
    duration_seconds: duration / 1000,

    git_commit: options.gitCommit || getGitCommit(),
    git_branch: options.gitBranch || getGitBranch(),
    git_tag: getGitTag(),

    build_number: options.buildNumber ||
      process.env.CI_BUILD_NUMBER ||
      process.env.GITHUB_RUN_NUMBER ||
      process.env.CI_JOB_ID ||
      null,
    ci_system: detectCISystem(),

    status: determineStatus(k6Data),
    performance_grade: calculateGrade(k6Data),
    overall_score: calculateScore(k6Data),

    vus_max: k6Data.metrics?.vus_max?.values?.max || k6Data.metrics?.vus_max?.values?.value ||
             k6Data.metrics?.vus_max?.max || k6Data.metrics?.vus_max?.value || 0,
    k6_version: k6Data.k6_version || 'unknown',
    reporter_version: reporterVersion,
    notes: options.notes || null
  };
}

/**
 * Extract metrics data from k6 summary
 * Supports both k6 summary formats:
 * - Newer format: metrics.http_reqs.count (direct)
 * - Older format: metrics.http_reqs.values.count (nested)
 */
export function extractMetricsData(k6Data) {
  const httpReqs = k6Data.metrics?.http_reqs?.values || k6Data.metrics?.http_reqs;
  const httpReqDuration = k6Data.metrics?.http_req_duration?.values || k6Data.metrics?.http_req_duration;
  const httpReqFailed = k6Data.metrics?.http_req_failed?.values || k6Data.metrics?.http_req_failed;
  const dataReceived = k6Data.metrics?.data_received?.values || k6Data.metrics?.data_received;
  const dataSent = k6Data.metrics?.data_sent?.values || k6Data.metrics?.data_sent;
  const checks = k6Data.metrics?.checks?.values || k6Data.metrics?.checks;

  // Calculate error rate
  const totalRequests = httpReqs?.count || 0;
  const failedRequests = httpReqFailed?.passes || 0;
  const errorRate = totalRequests > 0 ? (failedRequests / totalRequests) * 100 : 0;

  // Calculate check pass rate
  const checksPasses = checks?.passes || 0;
  const checksFails = checks?.fails || 0;
  const checksTotal = checksPasses + checksFails;
  const checksPassRate = checksTotal > 0 ? (checksPasses / checksTotal) * 100 : 0;

  // Count thresholds - they are nested inside metrics
  let thresholdsTotal = 0;
  let thresholdsPassed = 0;
  let thresholdsFailed = 0;

  if (k6Data.metrics) {
    Object.values(k6Data.metrics).forEach(metric => {
      if (metric.thresholds) {
        Object.values(metric.thresholds).forEach(threshold => {
          thresholdsTotal++;
          if (threshold.ok) thresholdsPassed++;
          else thresholdsFailed++;
        });
      }
    });
  }

  return {
    total_requests: totalRequests,
    request_rate: httpReqs?.rate || 0,
    data_received: dataReceived?.count || 0,
    data_sent: dataSent?.count || 0,

    avg_response_time: httpReqDuration?.avg || 0,
    min_response_time: httpReqDuration?.min || 0,
    max_response_time: httpReqDuration?.max || 0,
    p50_response_time: httpReqDuration?.med || 0,
    p90_response_time: httpReqDuration?.['p(90)'] || 0,
    p95_response_time: httpReqDuration?.['p(95)'] || 0,
    p99_response_time: httpReqDuration?.['p(99)'] || httpReqDuration?.p99 || 0,

    error_rate: errorRate,
    error_count: failedRequests,

    checks_total: checksTotal,
    checks_passed: checksPasses,
    checks_failed: checksFails,
    checks_pass_rate: checksPassRate,

    thresholds_total: thresholdsTotal,
    thresholds_passed: thresholdsPassed,
    thresholds_failed: thresholdsFailed
  };
}

/**
 * Extract custom metrics (Counter, Rate, Gauge, Trend) from k6 summary
 * Filters out standard k6 metrics to only capture user-defined custom metrics
 */
export function extractCustomMetrics(k6Data) {
  const customMetrics = [];

  // Standard k6 metrics to exclude (not custom user metrics)
  const standardMetrics = new Set([
    'http_reqs',
    'http_req_duration',
    'http_req_blocked',
    'http_req_connecting',
    'http_req_tls_handshaking',
    'http_req_sending',
    'http_req_waiting',
    'http_req_receiving',
    'http_req_failed',
    'data_received',
    'data_sent',
    'checks',
    'iterations',
    'iteration_duration',
    'vus',
    'vus_max',
    'dropped_iterations'
  ]);

  if (!k6Data.metrics) return customMetrics;

  for (const [metricName, metricData] of Object.entries(k6Data.metrics)) {
    // Skip standard k6 metrics
    if (standardMetrics.has(metricName)) continue;

    // Skip metrics with tags (e.g., "http_req_duration{expected_response:true}")
    if (metricName.includes('{')) continue;

    const values = metricData.values || metricData;
    const type = getMetricType(values);

    const customMetric = {
      metric_name: metricName,
      metric_type: type
    };

    // Extract values based on metric type
    switch (type) {
      case 'counter':
        customMetric.count = values.count;
        customMetric.rate = values.rate;
        break;

      case 'rate':
        customMetric.passes = values.passes || 0;
        customMetric.fails = values.fails || 0;
        customMetric.rate_value = values.rate || values.value || 0;
        break;

      case 'gauge':
        customMetric.gauge_value = values.value;
        customMetric.gauge_min = values.min;
        customMetric.gauge_max = values.max;
        break;

      case 'trend':
        customMetric.avg = values.avg;
        customMetric.min = values.min;
        customMetric.max = values.max;
        customMetric.med = values.med;
        customMetric.p50 = values.med; // p50 is same as median
        customMetric.p75 = values['p(75)'];
        customMetric.p90 = values['p(90)'];
        customMetric.p95 = values['p(95)'];
        customMetric.p99 = values['p(99)'];
        break;

      default:
        // Unknown type, skip
        continue;
    }

    customMetrics.push(customMetric);
  }

  return customMetrics;
}

/**
 * Determine metric type based on its properties
 */
function getMetricType(values) {
  if (!values) return null;

  // Rate: has passes/fails
  if (values.hasOwnProperty('passes') && values.hasOwnProperty('fails')) {
    return 'rate';
  }

  // Counter: has count and rate
  if (values.hasOwnProperty('count') && values.hasOwnProperty('rate')) {
    return 'counter';
  }

  // Trend: has percentiles
  if (values.hasOwnProperty('avg') || values.hasOwnProperty('p(90)')) {
    return 'trend';
  }

  // Gauge: has value
  if (values.hasOwnProperty('value') && values.hasOwnProperty('min') && values.hasOwnProperty('max')) {
    return 'gauge';
  }

  return null;
}

// Helper functions
function getGitCommit() {
  try {
    return execSync('git rev-parse HEAD', { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

function getGitBranch() {
  try {
    return execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

function getGitTag() {
  try {
    return execSync('git describe --tags --exact-match', { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

function detectCISystem() {
  if (process.env.GITHUB_ACTIONS) return 'GitHub Actions';
  if (process.env.GITLAB_CI) return 'GitLab CI';
  if (process.env.JENKINS_URL) return 'Jenkins';
  if (process.env.CIRCLECI) return 'CircleCI';
  if (process.env.TRAVIS) return 'Travis CI';
  if (process.env.BUILDKITE) return 'Buildkite';
  return null;
}

function determineStatus(k6Data) {
  // Check if any thresholds failed
  if (k6Data.thresholds) {
    const anyFailed = Object.values(k6Data.thresholds).some(t => !t.ok);
    if (anyFailed) return 'FAILED';
  }

  return 'PASSED';
}

function calculateGrade(k6Data) {
  const score = calculateScore(k6Data);

  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

function calculateScore(k6Data) {
  let score = 100;

  const metrics = k6Data.metrics || {};

  // Support both old and new k6 formats with dual fallback
  const httpReqDuration = metrics.http_req_duration?.values || metrics.http_req_duration;
  const httpReqFailed = metrics.http_req_failed?.values || metrics.http_req_failed;
  const checks = metrics.checks?.values || metrics.checks;

  // Deduct for high response times
  const p95 = httpReqDuration?.['p(95)'];
  if (p95) {
    if (p95 > 1000) score -= 30;  // > 1s is bad
    else if (p95 > 500) score -= 20;
    else if (p95 > 200) score -= 10;
  }

  // Deduct for errors (http_req_failed.value is the error rate as decimal)
  const errorRate = httpReqFailed?.value || 0;
  if (errorRate > 0.05) score -= 30;  // > 5% errors
  else if (errorRate > 0.01) score -= 15;

  // Deduct for failed checks
  if (checks && (checks.passes || checks.fails)) {
    const passRate = checks.passes / (checks.passes + checks.fails);
    if (passRate < 0.9) score -= 20;
    else if (passRate < 0.95) score -= 10;
  }

  // Deduct for failed thresholds
  if (k6Data.thresholds) {
    const failedCount = Object.values(k6Data.thresholds).filter(t => !t.ok).length;
    score -= failedCount * 10;
  }

  return Math.max(0, Math.min(100, score));
}
