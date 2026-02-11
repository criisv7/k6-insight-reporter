/**
 * k6-Reporter Bundle Entry Point
 *
 * Browser-compatible ES module for use in k6's handleSummary() function
 * Generates HTML reports without Node.js dependencies (fs, path, require)
 */

import { MicroTemplateEngine } from './template-engine.js';
import { HTML_TEMPLATE } from './template.js';
import { processK6Data } from '../core/data-processor.js';
import { generateChartConfigs } from '../visualization/chart-factory.js';

/**
 * Generate HTML report from k6 summary data
 *
 * @param {Object} k6Data - k6 handleSummary() data
 * @param {Object} options - Configuration options
 * @param {string} options.title - Report title
 * @param {string} options.environment - Environment name
 * @param {string} options.gitCommit - Git commit hash
 * @param {string} options.gitBranch - Git branch name
 * @param {string} options.buildNumber - CI/CD build number
 * @returns {string} - Complete HTML report as string
 */
export function htmlReport(k6Data, options = {}) {
  try {
    // Prepare metadata
    const metadata = {
      timestamp: Date.now(),
      testName: options.title || 'k6 Performance Report',
      environment: options.environment || 'unknown',
      gitCommit: options.gitCommit || null,
      gitBranch: options.gitBranch || null,
      buildNumber: options.buildNumber || null
    };

    // Process k6 data (already browser-compatible)
    const processedData = processK6Data(k6Data, metadata);

    // Generate chart configurations (already browser-compatible)
    const chartConfigs = generateChartConfigs(processedData, {
      enableHistory: false,  // No history in k6 bundle (single-run only)
      chartTypes: []         // Generate all chart types
    });

    // Serialize charts to JSON string
    // Chart.js configs are pure objects, can be safely stringified
    const chartConfigsJson = JSON.stringify(chartConfigs);

    // Prepare template data
    const templateData = {
      // Metadata
      testName: processedData.testName,
      timestamp: formatTimestamp(processedData.timestamp),
      environment: processedData.environment,
      gitCommit: processedData.gitCommit ? processedData.gitCommit.substring(0, 7) : null,
      gitBranch: processedData.gitBranch,
      buildNumber: processedData.buildNumber,

      // Overall status
      status: processedData.status,
      performanceGrade: processedData.performanceGrade,
      overallScore: processedData.overallScore,

      // Key metrics
      keyMetrics: processedData.keyMetrics,

      // Metrics by category
      metrics: processedData.metrics,

      // Groups and checks
      groups: processedData.groups,
      hasGroups: processedData.groups && processedData.groups.length > 0,

      // Thresholds
      thresholds: processedData.thresholds,
      hasThresholds: processedData.thresholds && processedData.thresholds.total > 0,

      // Charts
      chartConfigsJson,
      chartIds: Object.keys(chartConfigs),
      hasCharts: Object.keys(chartConfigs).length > 0,

      // URL-level metrics (always null in k6 bundle - set by enhance-report.js)
      urlMetrics: null,
      hasUrlMetrics: false,

      // Footer
      generatedAt: new Date().toLocaleString()
    };

    // Render template using micro template engine
    const engine = new MicroTemplateEngine();
    const html = engine.render(HTML_TEMPLATE, templateData);

    // Clean up malformed HTML artifacts from template engine bug
    // Remove literal "></div> and leftover {{/if}} tags when nested conditionals are mishandled
    // Remove entire URL metrics section if hasUrlMetrics is false (including orphaned closing divs)
    const cleanedHtml = html
      .replace(/"\s*>\s*<\/div>/g, '')
      .replace(/\{\{\/if\}\}/g, '')
      .replace(/<h3 class="subsection-title">📉 Top Slowest URLs[\s\S]*?(?=<div class="groups-section">)/g, '')
      .replace(/\s*<\/div>\s*<\/div>\s*(?=<div class="groups-section">)/g, '');

    return cleanedHtml;

  } catch (error) {
    console.error('Error generating k6 report:', error);

    // Return minimal error report
    return generateErrorReport(error, k6Data);
  }
}

/**
 * Format timestamp to human-readable format
 */
function formatTimestamp(timestamp) {
  if (!timestamp) return new Date().toLocaleString();

  const date = new Date(timestamp);
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
}

/**
 * Generate minimal error report when main report generation fails
 */
function generateErrorReport(error, k6Data) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>k6 Report Error</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            max-width: 900px;
            margin: 50px auto;
            padding: 20px;
            background: #f5f5f5;
        }
        .error-container {
            background: white;
            border-radius: 8px;
            padding: 30px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        h1 {
            color: #e53e3e;
            margin-top: 0;
        }
        pre {
            background: #f7fafc;
            border: 1px solid #e2e8f0;
            border-radius: 4px;
            padding: 15px;
            overflow-x: auto;
        }
        .stack-trace {
            font-size: 12px;
            color: #4a5568;
        }
    </style>
</head>
<body>
    <div class="error-container">
        <h1>❌ Error Generating k6 Report</h1>
        <p><strong>Error Message:</strong></p>
        <pre>${error.message || String(error)}</pre>

        ${error.stack ? `
        <p><strong>Stack Trace:</strong></p>
        <pre class="stack-trace">${error.stack}</pre>
        ` : ''}

        <h2>k6 Summary Data</h2>
        <pre>${JSON.stringify(k6Data, null, 2)}</pre>

        <p>
            <strong>Tip:</strong> This error report is generated when the main report template fails to render.
            Check the error message above for details, and ensure your k6 data is in the expected format.
        </p>
    </div>
</body>
</html>`;
}

// Default export
export default htmlReport;
