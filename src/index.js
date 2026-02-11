/**
 * k6 HTML Reporter
 * Main entry point for generating comprehensive HTML reports from k6 load test results
 */

import { processK6Data } from './core/data-processor.js';
import { renderReport } from './core/template-renderer.js';
import { generateChartConfigs } from './visualization/chart-factory.js';

// Historical tracking (Phase 2)
import { DatabaseManager } from './history/database.js';
import { TestRunRepository } from './history/repository.js';
import { extractTestRunData, extractMetricsData, extractCustomMetrics } from './history/extractor.js';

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

  // Historical tracking
  saveHistory: true,        // Auto-save test results to database
  dbPath: null,             // Custom database path (null = auto-detect)
  retentionDays: 90,        // Auto-cleanup runs older than 90 days
  project: 'default',       // Project name for grouping test runs
  environment: 'unknown',   // Environment name (dev, staging, prod, etc.)
  quiet: false,             // Suppress history save messages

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

    const processedData = processK6Data(k6Data, metadata, {
      urlMetrics: config.urlMetrics
    });

    // Add time-series data if provided
    if (config.timeSeriesData) {
      processedData.timeSeriesData = config.timeSeriesData;
    }

    // Historical tracking - Save test results to database
    let historicalData = null;
    let baselineRun = null;

    if (config.saveHistory !== false) {
      try {
        const db = new DatabaseManager(config.dbPath);
        db.connect();
        const repo = new TestRunRepository(db.db);

        // Extract and save test run data
        const testRunData = extractTestRunData(k6Data, {
          project: config.project || config.metadata.projectName || 'default',
          title: config.title,
          environment: config.metadata.environment || config.environment || 'unknown',
          gitCommit: config.metadata.gitCommit,
          gitBranch: config.metadata.gitBranch,
          buildNumber: config.metadata.buildNumber,
          notes: config.notes
        });

        const metricsData = extractMetricsData(k6Data);

        // Extract URL metrics if available
        let urlMetricsData = null;
        if (config.urlMetrics && Array.isArray(config.urlMetrics.urls)) {
          urlMetricsData = config.urlMetrics.urls;
        }

        // Extract custom metrics (Counter, Rate, Gauge, Trend)
        const customMetricsData = extractCustomMetrics(k6Data);

        const runId = repo.saveTestRun(testRunData, metricsData, urlMetricsData, customMetricsData);

        // Auto-cleanup old runs if retention policy is specified
        if (config.retentionDays) {
          repo.cleanupOldRuns(testRunData.project_name, config.retentionDays);
        }

        db.close();

        // Log success (only if not in quiet mode)
        if (!config.quiet) {
          console.log(`✅ Test results saved to history (ID: ${runId.substring(0, 8)})`);
          if (urlMetricsData) {
            console.log(`   📊 Saved ${urlMetricsData.length} URL metrics`);
          }
          if (customMetricsData && customMetricsData.length > 0) {
            console.log(`   🔢 Saved ${customMetricsData.length} custom metrics`);
          }
        }
      } catch (error) {
        // Don't fail the report generation if history saving fails
        console.warn('⚠️  Failed to save to history:', error.message);
      }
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
      // : Implement in Phase 3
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
      // : Implement in Phase 3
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
      // : Implement in Phase 3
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
  // : Implement in Phase 2
  // const config = mergeConfig(DEFAULT_CONFIG, options);
  // const historyManager = new HistoryManager(config.historyDir);
  // historyManager.setBaseline(runId, baselineName);
  throw new Error('setBaseline is not yet implemented (Phase 2 feature)');
}

/**
 * Helper function to compare multiple test runs (Phase 2)
 */
function compareReports(runIds, options = {}) {
  // : Implement in Phase 2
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
  // For ES modules, version should be imported from package.json at build time
  // or hardcoded here. For now, return a default.
  return '1.0.0';
}

// Export main API (CommonJS - commented for ES module compatibility)
// module.exports = {
//   htmlReport,
//   setBaseline,
//   compareReports,
//   getVersion
// };
//
// // Default export for ES modules
// module.exports.default = htmlReport;

// ES module exports
export {
  htmlReport,
  setBaseline,
  compareReports,
  getVersion
};

export default htmlReport;
