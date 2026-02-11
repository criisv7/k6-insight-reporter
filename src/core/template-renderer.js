/**
 * Template Renderer
 * Compiles and renders Handlebars templates with processed k6 data
 */

const Handlebars = require('handlebars');
const fs = require('fs');
const path = require('path');
const { serializeChartsForHTML } = require('../visualization/chart-factory');

// Register Handlebars helpers
registerHelpers();

/**
 * Render HTML report from processed data and chart configs
 */
function renderReport(processedData, chartConfigs, options = {}) {
  const {
    theme = 'default',
    title = 'k6 Performance Report'
  } = options;

  // Load template based on theme
  const templatePath = getTemplatePath(theme);
  const templateSource = fs.readFileSync(templatePath, 'utf-8');

  // Compile template
  const template = Handlebars.compile(templateSource);

  // Prepare template data
  const templateData = prepareTemplateData(processedData, chartConfigs, options);

  // Render HTML
  const html = template(templateData);

  return html;
}

/**
 * Prepare data for template rendering
 */
function prepareTemplateData(processedData, chartConfigs, options) {
  // Serialize chart configs for embedding in HTML
  const serializedCharts = serializeChartsForHTML(chartConfigs);
  const chartConfigsJson = JSON.stringify(serializedCharts);

  return {
    // Test metadata
    testName: processedData.testName || options.title || 'k6 Load Test',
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

    // URL-level metrics
    urlMetrics: processedData.urlMetrics,
    hasUrlMetrics: processedData.urlMetrics && processedData.urlMetrics.urls && processedData.urlMetrics.urls.length > 0,

    // Charts
    chartConfigsJson,
    chartIds: Object.keys(chartConfigs),
    hasCharts: Object.keys(chartConfigs).length > 0,

    // Footer
    generatedAt: new Date().toLocaleString()
  };
}

/**
 * Get template path based on theme
 */
function getTemplatePath(theme) {
  // When bundled, __dirname points to the dist directory
  // Templates are in dist/templates/, so we use './templates' relative to dist
  const templatesDir = path.join(__dirname, 'templates');

  switch (theme) {
    case 'dark':
      return path.join(templatesDir, 'dark', 'index.html');
    case 'minimal':
      return path.join(templatesDir, 'minimal', 'index.html');
    case 'default':
    default:
      return path.join(templatesDir, 'default', 'index.html');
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
 * Register Handlebars helpers
 */
function registerHelpers() {
  // Equality helper
  Handlebars.registerHelper('eq', function(a, b) {
    return a === b;
  });

  // Greater than helper
  Handlebars.registerHelper('gt', function(a, b) {
    return a > b;
  });

  // Less than helper
  Handlebars.registerHelper('lt', function(a, b) {
    return a < b;
  });

  // Format duration (milliseconds)
  Handlebars.registerHelper('formatDuration', function(ms) {
    if (ms === undefined || ms === null) return 'N/A';
    if (ms < 1) return `${(ms * 1000).toFixed(2)}µs`;
    if (ms < 1000) return `${ms.toFixed(2)}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(2)}s`;
    if (ms < 3600000) return `${(ms / 60000).toFixed(2)}min`;
    return `${(ms / 3600000).toFixed(2)}h`;
  });

  // Format percentage
  Handlebars.registerHelper('formatPercentage', function(value) {
    if (value === undefined || value === null) return 'N/A';
    return `${value.toFixed(1)}%`;
  });

  // Alias for formatPercentage
  Handlebars.registerHelper('formatPercent', function(value) {
    if (value === undefined || value === null) return 'N/A';
    return `${value.toFixed(1)}%`;
  });

  // Format rate (per second)
  Handlebars.registerHelper('formatRate', function(rate) {
    if (rate === undefined || rate === null) return 'N/A';
    if (rate < 1) return `${rate.toFixed(4)}/s`;
    if (rate < 1000) return `${rate.toFixed(2)}/s`;
    return `${(rate / 1000).toFixed(2)}k/s`;
  });

  // Format bytes
  Handlebars.registerHelper('formatBytes', function(bytes) {
    if (bytes === undefined || bytes === null) return 'N/A';
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  });

  // Format timestamp
  Handlebars.registerHelper('formatTimestamp', function(timestamp) {
    if (!timestamp) return 'N/A';
    const date = new Date(timestamp);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  });

  // Subtraction helper
  Handlebars.registerHelper('sub', function(a, b) {
    return a - b;
  });

  // Multiply helper
  Handlebars.registerHelper('multiply', function(a, b) {
    return a * b;
  });

  // Format generic value
  Handlebars.registerHelper('formatValue', function(value) {
    if (value === undefined || value === null) return 'N/A';
    if (typeof value === 'number') {
      return value.toFixed(2);
    }
    return value;
  });

  // Format number with precision
  Handlebars.registerHelper('formatNumber', function(value, precision) {
    if (value === undefined || value === null) return 'N/A';
    if (typeof value !== 'number') return value;
    const digits = precision !== undefined ? precision : 2;
    return value.toFixed(digits);
  });

  // Increment helper for ranking
  Handlebars.registerHelper('inc', function(value) {
    return parseInt(value) + 1;
  });

  // Substring helper
  Handlebars.registerHelper('substring', function(str, start, end) {
    if (!str) return '';
    return str.substring(start, end);
  });

  // Lookup helper for dynamic property access
  Handlebars.registerHelper('lookup', function(obj, field) {
    if (!obj || field === undefined) return undefined;
    return obj[field];
  });

  // JSON stringify helper
  Handlebars.registerHelper('json', function(context) {
    return JSON.stringify(context);
  });

  // If helper with comparison
  Handlebars.registerHelper('ifCond', function(v1, operator, v2, options) {
    switch (operator) {
      case '==':
        return (v1 == v2) ? options.fn(this) : options.inverse(this);
      case '===':
        return (v1 === v2) ? options.fn(this) : options.inverse(this);
      case '!=':
        return (v1 != v2) ? options.fn(this) : options.inverse(this);
      case '!==':
        return (v1 !== v2) ? options.fn(this) : options.inverse(this);
      case '<':
        return (v1 < v2) ? options.fn(this) : options.inverse(this);
      case '<=':
        return (v1 <= v2) ? options.fn(this) : options.inverse(this);
      case '>':
        return (v1 > v2) ? options.fn(this) : options.inverse(this);
      case '>=':
        return (v1 >= v2) ? options.fn(this) : options.inverse(this);
      case '&&':
        return (v1 && v2) ? options.fn(this) : options.inverse(this);
      case '||':
        return (v1 || v2) ? options.fn(this) : options.inverse(this);
      default:
        return options.inverse(this);
    }
  });

  // Safe conditional class helper
  Handlebars.registerHelper('errorClass', function(value, threshold) {
    if (value === undefined || value === null || threshold === undefined || threshold === null) {
      return 'success-color';
    }
    return (Number(value) > Number(threshold)) ? 'error-color' : 'success-color';
  });
}

// module.exports = {
//   renderReport,
//   prepareTemplateData,
//   getTemplatePath,
//   formatTimestamp
// };

// ES module exports
export {
  renderReport,
  prepareTemplateData,
  getTemplatePath,
  formatTimestamp
};
