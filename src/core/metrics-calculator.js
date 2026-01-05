/**
 * Metrics Calculator
 * Statistical calculations and comparisons for k6 metrics
 */

/**
 * Format bytes to human-readable format
 */
function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Format duration in milliseconds to human-readable format
 */
function formatDuration(ms) {
  if (ms < 1000) return `${ms.toFixed(2)}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(2)}s`;
  if (ms < 3600000) return `${(ms / 60000).toFixed(2)}min`;
  return `${(ms / 3600000).toFixed(2)}h`;
}

/**
 * Format rate (per second)
 */
function formatRate(rate) {
  if (rate < 1) return `${rate.toFixed(4)}/s`;
  if (rate < 1000) return `${rate.toFixed(2)}/s`;
  return `${(rate / 1000).toFixed(2)}k/s`;
}

/**
 * Calculate percentage
 */
function calculatePercentage(part, total) {
  if (total === 0) return 0;
  return (part / total) * 100;
}

/**
 * Calculate percentage change between two values
 */
function calculatePercentageChange(current, baseline) {
  if (baseline === 0) return current > 0 ? 100 : 0;
  return ((current - baseline) / baseline) * 100;
}

/**
 * Determine if a metric change is a regression
 */
function isRegression(current, baseline, threshold = 10) {
  const change = calculatePercentageChange(current, baseline);
  return change > threshold;
}

/**
 * Compare two test runs
 */
function compareRuns(currentRun, baselineRun) {
  const current = currentRun.keyMetrics;
  const baseline = baselineRun.keyMetrics;

  return {
    avgResponseTime: {
      current: current.avgResponseTime,
      baseline: baseline.avgResponseTime,
      change: calculatePercentageChange(current.avgResponseTime, baseline.avgResponseTime),
      isRegression: current.avgResponseTime > baseline.avgResponseTime * 1.1
    },
    p95ResponseTime: {
      current: current.p95ResponseTime,
      baseline: baseline.p95ResponseTime,
      change: calculatePercentageChange(current.p95ResponseTime, baseline.p95ResponseTime),
      isRegression: current.p95ResponseTime > baseline.p95ResponseTime * 1.1
    },
    totalRequests: {
      current: current.totalRequests,
      baseline: baseline.totalRequests,
      change: calculatePercentageChange(current.totalRequests, baseline.totalRequests),
      isRegression: current.totalRequests < baseline.totalRequests * 0.9
    },
    errorRate: {
      current: current.errorRate,
      baseline: baseline.errorRate,
      change: calculatePercentageChange(current.errorRate, baseline.errorRate),
      isRegression: current.errorRate > baseline.errorRate * 1.1
    },
    checksPassRate: {
      current: current.checksPassRate,
      baseline: baseline.checksPassRate,
      change: calculatePercentageChange(current.checksPassRate, baseline.checksPassRate),
      isRegression: current.checksPassRate < baseline.checksPassRate * 0.95
    }
  };
}

/**
 * Calculate trend from historical data
 */
function calculateTrend(historicalData, metricName) {
  if (!historicalData || historicalData.length < 2) {
    return { direction: 'stable', change: 0 };
  }

  // Get the last N runs
  const recentRuns = historicalData.slice(-10);
  const values = recentRuns.map(run => {
    switch (metricName) {
      case 'avgResponseTime':
        return run.keyMetrics.avgResponseTime;
      case 'p95ResponseTime':
        return run.keyMetrics.p95ResponseTime;
      case 'errorRate':
        return run.keyMetrics.errorRate;
      case 'throughput':
        return run.keyMetrics.requestRate;
      default:
        return 0;
    }
  });

  // Simple linear regression
  const n = values.length;
  const sumX = (n * (n - 1)) / 2;
  const sumY = values.reduce((a, b) => a + b, 0);
  const sumXY = values.reduce((sum, val, idx) => sum + val * idx, 0);
  const sumX2 = (n * (n - 1) * (2 * n - 1)) / 6;

  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);

  // Calculate percentage change
  const firstValue = values[0];
  const lastValue = values[values.length - 1];
  const change = calculatePercentageChange(lastValue, firstValue);

  let direction = 'stable';
  if (Math.abs(slope) < 0.01 && Math.abs(change) < 5) {
    direction = 'stable';
  } else if (slope > 0) {
    direction = 'increasing';
  } else {
    direction = 'decreasing';
  }

  return { direction, change, slope };
}

/**
 * Calculate statistics from an array of values
 */
function calculateStats(values) {
  if (!values || values.length === 0) {
    return { min: 0, max: 0, avg: 0, median: 0, stdDev: 0 };
  }

  const sorted = [...values].sort((a, b) => a - b);
  const sum = values.reduce((a, b) => a + b, 0);
  const avg = sum / values.length;

  // Calculate median
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];

  // Calculate standard deviation
  const squareDiffs = values.map(value => Math.pow(value - avg, 2));
  const avgSquareDiff = squareDiffs.reduce((a, b) => a + b, 0) / values.length;
  const stdDev = Math.sqrt(avgSquareDiff);

  return {
    min: sorted[0],
    max: sorted[sorted.length - 1],
    avg,
    median,
    stdDev
  };
}

/**
 * Calculate percentile from sorted array
 */
function calculatePercentile(sortedValues, percentile) {
  if (!sortedValues || sortedValues.length === 0) return 0;

  const index = (percentile / 100) * (sortedValues.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  const weight = index - lower;

  if (lower === upper) return sortedValues[lower];
  return sortedValues[lower] * (1 - weight) + sortedValues[upper] * weight;
}

/**
 * Group historical data by time period (day, week, month)
 */
function groupByTimePeriod(historicalData, period = 'day') {
  const grouped = {};

  historicalData.forEach(run => {
    const date = new Date(run.timestamp);
    let key;

    switch (period) {
      case 'hour':
        key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}-${date.getHours()}`;
        break;
      case 'day':
        key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
        break;
      case 'week':
        const weekNum = Math.ceil(date.getDate() / 7);
        key = `${date.getFullYear()}-${date.getMonth() + 1}-W${weekNum}`;
        break;
      case 'month':
        key = `${date.getFullYear()}-${date.getMonth() + 1}`;
        break;
      default:
        key = date.toISOString().split('T')[0];
    }

    if (!grouped[key]) {
      grouped[key] = [];
    }
    grouped[key].push(run);
  });

  return grouped;
}

/**
 * Aggregate metrics from grouped data
 */
function aggregateGroupedData(groupedData) {
  const aggregated = [];

  for (const [key, runs] of Object.entries(groupedData)) {
    const avgResponseTimes = runs.map(r => r.keyMetrics.avgResponseTime);
    const p95ResponseTimes = runs.map(r => r.keyMetrics.p95ResponseTime);
    const errorRates = runs.map(r => r.keyMetrics.errorRate);
    const checksPassRates = runs.map(r => r.keyMetrics.checksPassRate);
    const totalRequests = runs.map(r => r.keyMetrics.totalRequests);

    aggregated.push({
      period: key,
      count: runs.length,
      avgResponseTime: calculateStats(avgResponseTimes),
      p95ResponseTime: calculateStats(p95ResponseTimes),
      errorRate: calculateStats(errorRates),
      checksPassRate: calculateStats(checksPassRates),
      totalRequests: calculateStats(totalRequests)
    });
  }

  return aggregated;
}

module.exports = {
  formatBytes,
  formatDuration,
  formatRate,
  calculatePercentage,
  calculatePercentageChange,
  isRegression,
  compareRuns,
  calculateTrend,
  calculateStats,
  calculatePercentile,
  groupByTimePeriod,
  aggregateGroupedData
};
