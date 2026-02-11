/**
 * Data Processor for k6 summary data
 * Transforms k6's handleSummary() output into a structured format for visualization
 */

/**
 * Metric types in k6
 */
const METRIC_TYPES = {
  TREND: 'trend',       // Has percentiles (p90, p95, p99), avg, min, max, med
  RATE: 'rate',         // Has passes, fails, value
  COUNTER: 'counter',   // Has count, rate
  GAUGE: 'gauge'        // Has value, min, max
};

/**
 * Special metrics that need specific handling
 */
const SPECIAL_METRICS = {
  HTTP_REQ_DURATION: 'http_req_duration',
  HTTP_REQ_FAILED: 'http_req_failed',
  HTTP_REQS: 'http_reqs',
  CHECKS: 'checks',
  ITERATIONS: 'iterations',
  VUS: 'vus',
  VUS_MAX: 'vus_max',
  DATA_SENT: 'data_sent',
  DATA_RECEIVED: 'data_received'
};

/**
 * Determine the type of a metric based on its properties
 */
function getMetricType(metric) {
  // New format has explicit type property
  if (metric.type) {
    return metric.type;
  }

  // Fall back to old format detection
  const values = metric.values || metric;

  if (values.hasOwnProperty('passes') && values.hasOwnProperty('fails')) {
    return METRIC_TYPES.RATE;
  }
  if (values.hasOwnProperty('count') && values.hasOwnProperty('rate')) {
    return METRIC_TYPES.COUNTER;
  }
  if (values.hasOwnProperty('avg') || values.hasOwnProperty('p(90)')) {
    return METRIC_TYPES.TREND;
  }
  if (values.hasOwnProperty('value')) {
    return METRIC_TYPES.GAUGE;
  }
  return null;
}

/**
 * Categorize metrics by type
 */
function categorizeMetrics(metrics) {
  const categorized = {
    trends: [],
    rates: [],
    counters: [],
    gauges: []
  };

  for (const [name, metric] of Object.entries(metrics)) {
    // Skip metrics with tags (e.g., "http_req_duration{expected_response:true}")
    // These are k6's automatic tagged variants that duplicate the base metric
    if (name.includes('{')) {
      continue;
    }

    const type = getMetricType(metric);
    // Merge name with metric values (handle both old and new formats)
    const values = metric.values || metric;
    const metricData = { name, ...values };

    switch (type) {
      case METRIC_TYPES.TREND:
      case 'trend':
        categorized.trends.push(metricData);
        break;
      case METRIC_TYPES.RATE:
      case 'rate':
        categorized.rates.push(metricData);
        break;
      case METRIC_TYPES.COUNTER:
      case 'counter':
        categorized.counters.push(metricData);
        break;
      case METRIC_TYPES.GAUGE:
      case 'gauge':
        categorized.gauges.push(metricData);
        break;
    }
  }

  return categorized;
}

/**
 * Helper function to get metric values (handles both old and new k6 formats)
 * New format: { type: 'trend', values: { avg: 123, ... } }
 * Old format: { avg: 123, ... }
 */
function getMetricValues(metric) {
  if (!metric) return null;
  // New format has values property
  if (metric.values) return metric.values;
  // Old format has values directly on the metric
  return metric;
}

/**
 * Extract key metrics for summary cards
 */
function extractKeyMetrics(metrics) {
  const httpReqDuration = getMetricValues(
    metrics[SPECIAL_METRICS.HTTP_REQ_DURATION] ||
    metrics['http_req_duration']
  );
  const httpReqs = getMetricValues(metrics[SPECIAL_METRICS.HTTP_REQS]);
  const checks = getMetricValues(metrics[SPECIAL_METRICS.CHECKS]);
  const httpReqFailed = getMetricValues(metrics[SPECIAL_METRICS.HTTP_REQ_FAILED]);
  const vus = getMetricValues(metrics[SPECIAL_METRICS.VUS]);
  const vusMax = getMetricValues(metrics[SPECIAL_METRICS.VUS_MAX]);
  const iterations = getMetricValues(metrics[SPECIAL_METRICS.ITERATIONS]);
  const dataSent = getMetricValues(metrics[SPECIAL_METRICS.DATA_SENT]);
  const dataReceived = getMetricValues(metrics[SPECIAL_METRICS.DATA_RECEIVED]);

  return {
    avgResponseTime: httpReqDuration?.avg || 0,
    p50ResponseTime: httpReqDuration?.med || 0,
    p75ResponseTime: httpReqDuration?.['p(75)'] || 0,
    p90ResponseTime: httpReqDuration?.['p(90)'] || 0,
    p95ResponseTime: httpReqDuration?.['p(95)'] || 0,
    p99ResponseTime: httpReqDuration?.['p(99)'] || 0,
    minResponseTime: httpReqDuration?.min || 0,
    maxResponseTime: httpReqDuration?.max || 0,
    medResponseTime: httpReqDuration?.med || 0,

    totalRequests: httpReqs?.count || 0,
    requestRate: httpReqs?.rate || 0,

    checksPassed: checks?.passes || 0,
    checksFailed: checks?.fails || 0,
    checksPassRate: checks?.rate ? checks.rate * 100 : (checks?.value ? checks.value * 100 : 0),

    errorCount: httpReqFailed?.passes || 0,
    errorRate: httpReqFailed?.rate ? httpReqFailed.rate * 100 : (httpReqFailed?.value ? httpReqFailed.value * 100 : 0),

    vus: vus?.value || 0,
    vusMax: vusMax?.value || vusMax?.max || 0,

    iterations: iterations?.count || 0,
    iterationRate: iterations?.rate || 0,

    dataSent: dataSent?.count || 0,
    dataSentRate: dataSent?.rate || 0,
    dataReceived: dataReceived?.count || 0,
    dataReceivedRate: dataReceived?.rate || 0
  };
}

/**
 * Recursively count checks in a group hierarchy
 */
function countChecksInGroup(group) {
  let passes = 0;
  let fails = 0;

  // Count checks in current group
  if (group.checks) {
    // Handle both array and object formats
    const checksArray = Array.isArray(group.checks) ? group.checks : Object.values(group.checks);
    for (const check of checksArray) {
      passes += check.passes || 0;
      fails += check.fails || 0;
    }
  }

  // Recursively count checks in sub-groups
  if (group.groups) {
    // Handle both array and object formats
    const groupsArray = Array.isArray(group.groups) ? group.groups : Object.values(group.groups);
    for (const subGroup of groupsArray) {
      const subCounts = countChecksInGroup(subGroup);
      passes += subCounts.passes;
      fails += subCounts.fails;
    }
  }

  return { passes, fails };
}

/**
 * Process group hierarchy into a flat array with depth info
 */
function processGroups(rootGroup) {
  const groups = [];

  function traverse(group, depth = 0, parentPath = '') {
    if (!group.groups) return;

    // Handle both array and object formats
    const groupsArray = Array.isArray(group.groups) ? group.groups : Object.entries(group.groups).map(([name, data]) => ({ ...data, name }));

    for (const groupData of groupsArray) {
      const checks = [];
      const groupName = groupData.name || 'Unnamed Group';

      // Process checks in this group
      if (groupData.checks) {
        // Handle both array and object formats
        const checksArray = Array.isArray(groupData.checks) ? groupData.checks : Object.entries(groupData.checks).map(([name, data]) => ({ ...data, name }));

        for (const checkData of checksArray) {
          const checkName = checkData.name || 'Unnamed Check';
          checks.push({
            name: checkName,
            passes: checkData.passes || 0,
            fails: checkData.fails || 0,
            passRate: ((checkData.passes || 0) / ((checkData.passes || 0) + (checkData.fails || 0))) * 100 || 0
          });
        }
      }

      // Count total checks including sub-groups
      const totalCounts = countChecksInGroup(groupData);

      groups.push({
        name: groupName,
        path: groupData.path || parentPath + '::' + groupName,
        depth,
        checks,
        totalPasses: totalCounts.passes,
        totalFails: totalCounts.fails,
        totalPassRate: (totalCounts.passes / (totalCounts.passes + totalCounts.fails)) * 100 || 0,
        hasSubGroups: groupData.groups && (Array.isArray(groupData.groups) ? groupData.groups.length > 0 : Object.keys(groupData.groups).length > 0)
      });

      // Recursively process sub-groups
      traverse(groupData, depth + 1, groupData.path || parentPath + '::' + groupName);
    }
  }

  traverse(rootGroup);
  return groups;
}

/**
 * Extract URL and tags from metric name
 * e.g., "http_req_duration{url:https://example.com,name:My API}"
 * returns { baseMetric: "http_req_duration", tags: { url: "...", name: "..." } }
 */
function parseMetricTags(metricName) {
  const match = metricName.match(/^([^{]+)(?:\{([^}]+)\})?$/);
  if (!match) return { baseMetric: metricName, tags: {} };

  const baseMetric = match[1];
  const tagsString = match[2];
  const tags = {};

  if (tagsString) {
    const tagPairs = tagsString.split(',');
    for (const pair of tagPairs) {
      const [key, value] = pair.split(':').map(s => s.trim());
      tags[key] = value;
    }
  }

  return { baseMetric, tags };
}

/**
 * Calculate thresholds status
 */
function processThresholds(metrics) {
  const thresholds = {
    total: 0,
    passed: 0,
    failed: 0,
    list: [],
    byUrl: {} // URL-specific thresholds
  };

  for (const [metricName, metricData] of Object.entries(metrics)) {
    if (metricData.thresholds) {
      const { baseMetric, tags } = parseMetricTags(metricName);
      const url = tags.url || tags.name || null;

      for (const [thresholdName, thresholdData] of Object.entries(metricData.thresholds)) {
        thresholds.total++;
        if (thresholdData.ok) {
          thresholds.passed++;
        } else {
          thresholds.failed++;
        }

        const thresholdEntry = {
          metric: metricName,
          baseMetric: baseMetric,
          threshold: thresholdName,
          passed: thresholdData.ok,
          url: url,
          tags: tags
        };

        thresholds.list.push(thresholdEntry);

        // Group by URL if URL tag exists
        if (url) {
          if (!thresholds.byUrl[url]) {
            thresholds.byUrl[url] = {
              total: 0,
              passed: 0,
              failed: 0,
              thresholds: []
            };
          }
          thresholds.byUrl[url].total++;
          if (thresholdData.ok) {
            thresholds.byUrl[url].passed++;
          } else {
            thresholds.byUrl[url].failed++;
          }
          thresholds.byUrl[url].thresholds.push(thresholdEntry);
        }
      }
    }
  }

  return thresholds;
}

/**
 * Calculate overall test status
 */
function calculateStatus(keyMetrics, thresholds, groups) {
  // Check if there are failed thresholds
  if (thresholds.failed > 0) {
    return 'FAILED';
  }

  // Check if there are failed checks
  if (keyMetrics.checksFailed > 0) {
    return 'FAILED';
  }

  // Check groups for failures
  const hasGroupFailures = groups.some(g => g.totalFails > 0);
  if (hasGroupFailures) {
    return 'FAILED';
  }

  return 'PASSED';
}

/**
 * Calculate performance grade (A-F) based on response times and error rate
 */
function calculatePerformanceGrade(keyMetrics) {
  let score = 100;

  // Deduct points for slow response times
  if (keyMetrics.p95ResponseTime > 1000) score -= 30;
  else if (keyMetrics.p95ResponseTime > 500) score -= 20;
  else if (keyMetrics.p95ResponseTime > 300) score -= 10;

  // Deduct points for error rate
  if (keyMetrics.errorRate > 5) score -= 30;
  else if (keyMetrics.errorRate > 2) score -= 20;
  else if (keyMetrics.errorRate > 0.5) score -= 10;

  // Deduct points for failed checks
  if (keyMetrics.checksPassRate < 95) score -= 20;
  else if (keyMetrics.checksPassRate < 98) score -= 10;

  // Ensure score doesn't go negative
  score = Math.max(0, score);

  // Convert score to grade
  let grade;
  if (score >= 90) grade = 'A';
  else if (score >= 80) grade = 'B';
  else if (score >= 70) grade = 'C';
  else if (score >= 60) grade = 'D';
  else grade = 'F';

  return { grade, score };
}

/**
 * Main function to process k6 summary data
 * @param {Object} k6Data - Raw data from k6's handleSummary()
 * @param {Object} metadata - Additional metadata (gitCommit, environment, etc.)
 * @param {Object} options - Processing options (urlMetrics, etc.)
 * @returns {Object} Processed data ready for visualization
 */
function processK6Data(k6Data, metadata = {}, options = {}) {
  if (!k6Data || !k6Data.metrics) {
    throw new Error('Invalid k6 data: missing metrics');
  }

  const categorized = categorizeMetrics(k6Data.metrics);
  const keyMetrics = extractKeyMetrics(k6Data.metrics);
  const groups = processGroups(k6Data.root_group || {});
  const thresholds = processThresholds(k6Data.metrics);
  const status = calculateStatus(keyMetrics, thresholds, groups);
  const performanceResult = calculatePerformanceGrade(keyMetrics);

  return {
    // Metadata
    timestamp: metadata.timestamp || new Date().toISOString(),
    testName: metadata.testName || 'k6 Load Test',
    environment: metadata.environment || 'unknown',
    gitCommit: metadata.gitCommit || null,
    gitBranch: metadata.gitBranch || null,
    buildNumber: metadata.buildNumber || null,

    // Overall status
    status,
    performanceGrade: performanceResult.grade,
    overallScore: performanceResult.score,

    // Key metrics for summary cards
    keyMetrics,

    // Categorized metrics
    metrics: categorized,

    // Groups and checks
    groups,

    // Thresholds
    thresholds,

    // URL-level metrics (if provided)
    urlMetrics: options.urlMetrics || null,

    // Raw data (for advanced use cases)
    raw: k6Data
  };
}

// ES module exports (for k6 bundle)
export {
  processK6Data,
  categorizeMetrics,
  extractKeyMetrics,
  processGroups,
  countChecksInGroup,
  processThresholds,
  calculateStatus,
  calculatePerformanceGrade,
  METRIC_TYPES,
  SPECIAL_METRICS
};
