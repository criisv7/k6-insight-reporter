/**
 * Chart Factory
 * Generates Chart.js configurations based on processed k6 data
 */

const timeSeriesConfigs = require('./chart-configs/time-series');
const distributionConfigs = require('./chart-configs/distribution');
const comparisonConfigs = require('./chart-configs/comparison');
const gaugeConfigs = require('./chart-configs/gauge');

/**
 * Generate all chart configurations for the current run
 * @param {Object} processedData - Processed k6 data
 * @param {Object} options - Chart generation options
 * @returns {Object} Map of chart IDs to Chart.js configurations
 */
function generateChartConfigs(processedData, options = {}) {
  const {
    historicalData = null,
    baselineRun = null,
    enableHistory = false,
    chartTypes = []
  } = options;

  const charts = {};

  // Always include single-run charts
  addSingleRunCharts(charts, processedData, chartTypes);

  // Add historical charts if data is available
  if (enableHistory && historicalData && historicalData.length > 0) {
    addHistoricalCharts(charts, historicalData, chartTypes);
  }

  // Add comparison charts if baseline is available
  if (baselineRun) {
    addComparisonCharts(charts, processedData, baselineRun, chartTypes);
  }

  return charts;
}

/**
 * Add charts for current run (no historical data needed)
 */
function addSingleRunCharts(charts, processedData, chartTypes) {
  // Time-series charts (if time-series data is available)
  if (processedData.timeSeriesData) {
    const requestRateTrendConfig = timeSeriesConfigs.createRequestRateTrendConfig(processedData.timeSeriesData);
    if (requestRateTrendConfig) {
      charts.requestRateTrend = requestRateTrendConfig;
    }
  }

  // Distribution charts
  if (shouldIncludeChart('distribution', chartTypes)) {
    const responseTimeDistConfig = distributionConfigs.createResponseTimeDistributionConfig(processedData);
    if (responseTimeDistConfig) {
      charts.responseTimeDistribution = responseTimeDistConfig;
    }

    const requestsByGroupConfig = distributionConfigs.createRequestsByGroupConfig(processedData);
    if (requestsByGroupConfig) {
      charts.requestsByGroup = requestsByGroupConfig;
    }

    const httpMetricsConfig = distributionConfigs.createHttpMetricsConfig(processedData);
    if (httpMetricsConfig) {
      charts.httpMetrics = httpMetricsConfig;
    }

    const throughputMetricsConfig = distributionConfigs.createThroughputMetricsConfig(processedData);
    if (throughputMetricsConfig) {
      charts.throughputMetrics = throughputMetricsConfig;
    }

    // Status Code Distribution
    const statusCodeDistConfig = distributionConfigs.createStatusCodeDistributionConfig(processedData);
    if (statusCodeDistConfig) {
      charts.statusCodeDistribution = statusCodeDistConfig;
    }

    // Request Distribution by URL
    if (processedData.urlMetrics && processedData.urlMetrics.urls) {
      const requestDistByUrlConfig = distributionConfigs.createRequestDistributionByUrlConfig(processedData);
      if (requestDistByUrlConfig) {
        charts.requestDistributionByUrl = requestDistByUrlConfig;
      }
    }

    // Percentile Waterfall
    const percentileWaterfallConfig = distributionConfigs.createPercentileWaterfallConfig(processedData);
    if (percentileWaterfallConfig) {
      charts.percentileWaterfall = percentileWaterfallConfig;
    }
  }

  // URL-specific charts
  if (processedData.urlMetrics && processedData.urlMetrics.urls) {
    // URL Performance Comparison
    const urlPerformanceConfig = comparisonConfigs.createUrlPerformanceComparisonConfig(processedData);
    if (urlPerformanceConfig) {
      charts.urlPerformanceComparison = urlPerformanceConfig;
    }

    // URL Error Breakdown
    const urlErrorBreakdownConfig = comparisonConfigs.createUrlErrorBreakdownConfig(processedData);
    if (urlErrorBreakdownConfig) {
      charts.urlErrorBreakdown = urlErrorBreakdownConfig;
    }
  }

  // Threshold Breach Analysis
  if (processedData.thresholds && processedData.thresholds.total > 0) {
    const thresholdBreachConfig = comparisonConfigs.createThresholdBreachAnalysisConfig(processedData);
    if (thresholdBreachConfig) {
      charts.thresholdBreachAnalysis = thresholdBreachConfig;
    }
  }

  // Gauge charts
  if (shouldIncludeChart('gauge', chartTypes) || shouldIncludeChart('doughnut', chartTypes)) {
    const checksPassRateConfig = gaugeConfigs.createChecksPassRateGaugeConfig(processedData);
    if (checksPassRateConfig) {
      charts.checksPassRate = checksPassRateConfig;
    }

    const overallStatusConfig = gaugeConfigs.createOverallStatusGaugeConfig(processedData);
    if (overallStatusConfig) {
      charts.overallStatus = overallStatusConfig;
    }

    const thresholdStatusConfig = gaugeConfigs.createThresholdStatusGaugeConfig(processedData);
    if (thresholdStatusConfig) {
      charts.thresholdStatus = thresholdStatusConfig;
    }

    const vuUtilizationConfig = gaugeConfigs.createVUUtilizationGaugeConfig(processedData);
    if (vuUtilizationConfig) {
      charts.vuUtilization = vuUtilizationConfig;
    }
  }
}

/**
 * Add historical trend charts
 */
function addHistoricalCharts(charts, historicalData, chartTypes) {
  if (!shouldIncludeChart('line', chartTypes)) {
    return;
  }

  const responseTimeTrendConfig = timeSeriesConfigs.createResponseTimeTrendConfig(historicalData);
  if (responseTimeTrendConfig) {
    charts.responseTimeTrend = responseTimeTrendConfig;
  }

  const throughputTrendConfig = timeSeriesConfigs.createThroughputTrendConfig(historicalData);
  if (throughputTrendConfig) {
    charts.throughputTrend = throughputTrendConfig;
  }

  const errorRateTrendConfig = timeSeriesConfigs.createErrorRateTrendConfig(historicalData);
  if (errorRateTrendConfig) {
    charts.errorRateTrend = errorRateTrendConfig;
  }
}

/**
 * Add comparison charts
 */
function addComparisonCharts(charts, currentRun, baselineRun, chartTypes) {
  if (!shouldIncludeChart('bar', chartTypes) && !shouldIncludeChart('comparison', chartTypes)) {
    return;
  }

  const currentVsBaselineConfig = comparisonConfigs.createCurrentVsBaselineConfig(currentRun, baselineRun);
  if (currentVsBaselineConfig) {
    charts.currentVsBaseline = currentVsBaselineConfig;
  }

  const checksComparisonConfig = comparisonConfigs.createChecksComparisonConfig(currentRun, baselineRun);
  if (checksComparisonConfig) {
    charts.checksComparison = checksComparisonConfig;
  }
}

/**
 * Generate multi-run comparison chart
 */
function generateMultiRunComparisonChart(runs, metricName) {
  return comparisonConfigs.createMultiRunComparisonConfig(runs, metricName);
}

/**
 * Helper function to check if a chart type should be included
 */
function shouldIncludeChart(chartType, allowedTypes) {
  // If no types specified, include all
  if (!allowedTypes || allowedTypes.length === 0) {
    return true;
  }

  // Check if the chart type is in the allowed list
  return allowedTypes.includes(chartType);
}

/**
 * Serialize chart configs to JSON for embedding in HTML
 * Handles functions and undefined values
 */
function serializeChartsForHTML(charts) {
  const serialized = {};

  for (const [chartId, config] of Object.entries(charts)) {
    serialized[chartId] = JSON.parse(JSON.stringify(config, (key, value) => {
      // Handle functions (callback functions in options)
      if (typeof value === 'function') {
        return value.toString();
      }
      return value;
    }));
  }

  return serialized;
}

/**
 * Get chart configuration by ID
 */
function getChartConfig(chartId, processedData, options = {}) {
  const allCharts = generateChartConfigs(processedData, options);
  return allCharts[chartId] || null;
}

/**
 * Get list of available chart IDs for the given data and options
 */
function getAvailableChartIds(processedData, options = {}) {
  const allCharts = generateChartConfigs(processedData, options);
  return Object.keys(allCharts);
}

// CommonJS exports (for backward compatibility)
// module.exports = {
//   generateChartConfigs,
//   generateMultiRunComparisonChart,
//   serializeChartsForHTML,
//   getChartConfig,
//   getAvailableChartIds
// };

// ES module exports (for k6 bundle)
export {
  generateChartConfigs,
  generateMultiRunComparisonChart,
  serializeChartsForHTML,
  getChartConfig,
  getAvailableChartIds
};
