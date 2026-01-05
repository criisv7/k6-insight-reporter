/**
 * k6 HTML Reporter
 * Main entry point for generating comprehensive HTML reports from k6 load test results
 */

const { processK6Data } = require('./core/data-processor');
const { renderReport } = require('./core/template-renderer');
const { generateChartConfigs } = require('./visualization/chart-factory');

// Storage managers (for Phase 2 - historical tracking)
// const { HistoryManager } = require('./storage/history-manager');

// Exporters (for Phase 3 - multiple export formats)
// const { exportToPDF } = require('./exporters/pdf-exporter');
// const { exportToJSON } = require('./exporters/json-exporter');
// const { exportToCSV } = require('./exporters/csv-exporter');

// CI/CD integrations (for Phase 3)
// const { generateBadges } = require('./ci/badge-generator');
// const { reportStatus } = require('./ci/status-reporter');
// const { sendWebhooks } = require('./ci/webhook-client');

/**
 * Default configuration
 */
const DEFAULT_CONFIG = {
  // Report options
  title: 'k6 Performance Report',
  theme: 'default',

  // Historical tracking (Phase 2)
  enableHistory: false,
  historyDir: './.k6-history',
  historyLimit: 100,
  compareToBaseline: false,
  baselineId: null,

  // Export options (Phase 3)
  exports: null,  // { pdf: './report.pdf', json: './data.json', csv: './metrics/' }

  // CI/CD options (Phase 3)
  ci: null,  // { badges: './badges/', status: 'github', failOnRegression: false }

  // Webhook options (Phase 3)
  webhooks: null,  // [{ url: '...', events: ['test_completed'] }]

  // Custom metadata
  metadata: {},

  // Visualization options
  charts: {
    enableZoom: true,
    enablePan: true,
    animations: true,
    responsive: true
  },

  // Display sections
  sections: {
    summary: true,
    trends: true,
    groups: true,
    thresholds: true,
    customMetrics: true
  },

  // Alert thresholds
  alerts: {
    responseTimeThreshold: 500,
    errorRateThreshold: 5,
    checksPassRateThreshold: 95
  }
};

/**
 * Main function to generate HTML report
 * @param {Object} k6Data - Raw data from k6's handleSummary() callback
 * @param {Object} options - Configuration options
 * @returns {string} HTML report as string
 */
function htmlReport(k6Data, options = {}) {
  try {
    // Merge options with defaults
    const config = mergeConfig(DEFAULT_CONFIG, options);

    // Validate input
    validateK6Data(k6Data);

    // Process k6 data
    const metadata = {
      timestamp: new Date().toISOString(),
      testName: config.title,
      environment: config.metadata.environment,
      gitCommit: config.metadata.gitCommit,
      gitBranch: config.metadata.gitBranch,
      buildNumber: config.metadata.buildNumber
    };

    const processedData = processK6Data(k6Data, metadata);

    // Add time-series data if provided
    if (config.timeSeriesData) {
      processedData.timeSeriesData = config.timeSeriesData;
    }

    // Historical tracking (Phase 2 - currently disabled)
    let historicalData = null;
    let baselineRun = null;

    if (config.enableHistory) {
      // TODO: Implement in Phase 2
      // const historyManager = new HistoryManager(config.historyDir);
      // historyManager.saveRun(processedData);
      // historicalData = historyManager.getRecentRuns(config.historyLimit);
      //
      // if (config.compareToBaseline && config.baselineId) {
      //   baselineRun = historyManager.getRun(config.baselineId);
      // }
    }

    // Generate chart configurations
    const chartConfigs = generateChartConfigs(processedData, {
      historicalData,
      baselineRun,
      enableHistory: config.enableHistory,
      chartTypes: config.charts.types || []
    });

    // Render HTML template
    const html = renderReport(processedData, chartConfigs, config);

    // Handle exports (Phase 3 - currently disabled)
    if (config.exports) {
      // TODO: Implement in Phase 3
      // if (config.exports.pdf) {
      //   await exportToPDF(html, config.exports.pdf);
      // }
      // if (config.exports.json) {
      //   exportToJSON(processedData, config.exports.json);
      // }
      // if (config.exports.csv) {
      //   exportToCSV(processedData, config.exports.csv);
      // }
    }

    // Handle CI/CD integration (Phase 3 - currently disabled)
    if (config.ci) {
      // TODO: Implement in Phase 3
      // if (config.ci.badges) {
      //   generateBadges(processedData, config.ci.badges);
      // }
      // if (config.ci.status) {
      //   reportStatus(processedData, config.ci.status);
      // }
      // if (config.ci.failOnRegression && baselineRun) {
      //   const regression = detectRegression(processedData, baselineRun, config.ci.regressionThreshold);
      //   if (regression) {
      //     process.exit(1);
      //   }
      // }
    }

    // Send webhooks (Phase 3 - currently disabled)
    if (config.webhooks) {
      // TODO: Implement in Phase 3
      // sendWebhooks(processedData, config.webhooks);
    }

    // Check for test failures and set exit code if needed
    if (config.ci && config.ci.failOnTestFailure && processedData.status === 'FAILED') {
      process.exitCode = 1;
    }

    return html;

  } catch (error) {
    console.error('Error generating k6 report:', error);
    throw error;
  }
}

/**
 * Merge user configuration with defaults
 */
function mergeConfig(defaults, userConfig) {
  const merged = { ...defaults };

  for (const key in userConfig) {
    if (userConfig[key] !== undefined) {
      if (typeof userConfig[key] === 'object' && !Array.isArray(userConfig[key]) && userConfig[key] !== null) {
        merged[key] = { ...defaults[key], ...userConfig[key] };
      } else {
        merged[key] = userConfig[key];
      }
    }
  }

  return merged;
}

/**
 * Validate k6 data structure
 */
function validateK6Data(data) {
  if (!data) {
    throw new Error('k6 data is required');
  }

  if (!data.metrics) {
    throw new Error('k6 data must include metrics object');
  }

  // Warn if root_group is missing (optional but recommended)
  if (!data.root_group) {
    console.warn('Warning: k6 data does not include root_group (test groups and checks will not be displayed)');
  }
}

/**
 * Helper function to set baseline for future comparisons (Phase 2)
 */
function setBaseline(runId, baselineName, options = {}) {
  // TODO: Implement in Phase 2
  // const config = mergeConfig(DEFAULT_CONFIG, options);
  // const historyManager = new HistoryManager(config.historyDir);
  // historyManager.setBaseline(runId, baselineName);
  throw new Error('setBaseline is not yet implemented (Phase 2 feature)');
}

/**
 * Helper function to compare multiple test runs (Phase 2)
 */
function compareReports(runIds, options = {}) {
  // TODO: Implement in Phase 2
  // const config = mergeConfig(DEFAULT_CONFIG, options);
  // const historyManager = new HistoryManager(config.historyDir);
  // const runs = runIds.map(id => historyManager.getRun(id));
  // return generateComparisonReport(runs, config);
  throw new Error('compareReports is not yet implemented (Phase 2 feature)');
}

/**
 * Get version information
 */
function getVersion() {
  const packageJson = require('../package.json');
  return packageJson.version;
}

// Export main API
module.exports = {
  htmlReport,
  setBaseline,
  compareReports,
  getVersion
};

// Default export for ES modules
module.exports.default = htmlReport;
