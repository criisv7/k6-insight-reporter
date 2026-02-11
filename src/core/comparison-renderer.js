/**
 * Comparison Report Renderer
 * Renders comparison reports using Handlebars templates
 */

import Handlebars from 'handlebars';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Register Handlebars helpers
registerHelpers();

/**
 * Render comparison HTML report from test runs
 */
function renderComparisonReport(runs, projectName, urlMetrics = {}, options = {}) {
  const {
    theme = 'default',
    output = 'comparison.html'
  } = options;

  // Load template
  const templatePath = getComparisonTemplatePath(theme);
  const templateSource = fs.readFileSync(templatePath, 'utf-8');
  const template = Handlebars.compile(templateSource);

  // Prepare template data
  const templateData = prepareComparisonData(runs, projectName, urlMetrics);

  // Render HTML
  const html = template(templateData);

  return html;
}

/**
 * Get comparison template path based on theme
 */
function getComparisonTemplatePath(theme) {
  // Templates are in src/templates (one level up from src/core)
  const templatesDir = path.join(__dirname, '..', 'templates');

  switch (theme) {
    case 'dark':
      return path.join(templatesDir, 'dark', 'comparison.html');
    case 'minimal':
      return path.join(templatesDir, 'minimal', 'comparison.html');
    case 'default':
    default:
      return path.join(templatesDir, 'default', 'comparison.html');
  }
}

/**
 * Prepare data for comparison template
 */
function prepareComparisonData(runs, projectName, urlMetrics) {
  const latestRun = runs[0];
  const runLabels = runs.map((r, i) => i === 0 ? 'Latest' : `Run ${i + 1}`);

  // Calculate trends
  const trends = calculateTrends(runs);

  // Process URL metrics
  const urlMetricsSections = generateUrlMetricsSectionsHTML(runs, urlMetrics);

  // Prepare latest run URL metrics for charts
  const latestRunUrlMetrics = urlMetrics[latestRun.id] || [];
  const urlMetricsJson = JSON.stringify(latestRunUrlMetrics);

  return {
    projectName,
    runCount: runs.length,
    runs,
    runsJson: JSON.stringify(runs),
    labelsJson: JSON.stringify(runLabels.reverse()),
    latestRun,
    trendClass: trends.classes,
    trendValue: trends.values,
    urlMetricsSections,
    urlMetricsJson,
    generatedAt: new Date().toLocaleString()
  };
}

/**
 * Calculate trend indicators
 */
function calculateTrends(runs) {
  if (runs.length < 2) {
    return {
      classes: { p95: '', requests: '', errorRate: '' },
      values: { p95: 'N/A', requests: 'N/A', errorRate: 'N/A' }
    };
  }

  const latest = runs[0];
  const previous = runs[1];

  const trends = {
    classes: {},
    values: {}
  };

  // p95 response time (lower is better)
  const p95Diff = (latest.p95_response_time || 0) - (previous.p95_response_time || 0);
  trends.classes.p95 = p95Diff > 0 ? 'negative' : 'positive';
  trends.values.p95 = p95Diff.toFixed(0) + 'ms ' + (p95Diff > 0 ? '↑' : '↓');

  // Total requests (higher is better)
  const requestsDiff = (latest.total_requests || 0) - (previous.total_requests || 0);
  trends.classes.requests = requestsDiff > 0 ? 'positive' : 'negative';
  trends.values.requests = requestsDiff.toFixed(0) + ' ' + (requestsDiff > 0 ? '↑' : '↓');

  // Error rate (lower is better)
  const errorDiff = (latest.error_rate || 0) - (previous.error_rate || 0);
  trends.classes.errorRate = errorDiff > 0 ? 'negative' : 'positive';
  trends.values.errorRate = errorDiff.toFixed(2) + (errorDiff > 0 ? '↑' : '↓');

  return trends;
}

/**
 * Generate URL metrics sections HTML
 */
function generateUrlMetricsSectionsHTML(runs, urlMetrics) {
  // Check if we have any URL metrics
  const hasUrlMetrics = Object.keys(urlMetrics).length > 0 &&
                        Object.values(urlMetrics).some(metrics => metrics && metrics.length > 0);

  if (!hasUrlMetrics) {
    return `
      <h2 class="section-title" style="margin-top: 40px;">📊 URL Metrics</h2>
      <div style="color: var(--text-secondary); padding: 20px; background: var(--card-background); border-radius: 8px; box-shadow: var(--shadow);">
        No URL metrics available. URL metrics are collected when tests are run with detailed JSON output (--out json=file.json).
      </div>
    `;
  }

  // Organize URLs by category
  const allUrls = new Map();

  // Collect all unique URLs and their metrics per run
  runs.forEach(run => {
    const metricsForRun = urlMetrics[run.id] || [];
    metricsForRun.forEach(metric => {
      const key = `${metric.method}:${metric.url}`;
      if (!allUrls.has(key)) {
        allUrls.set(key, {
          url: metric.url,
          name: metric.name || metric.url,
          method: metric.method,
          byRun: {}
        });
      }
      allUrls.get(key).byRun[run.id] = metric;
    });
  });

  // Get top slowest URLs (by average p95 across all runs)
  const urlsWithP95 = Array.from(allUrls.values())
    .map(url => {
      const p95Values = runs
        .map(run => url.byRun[run.id]?.p95_response_time || 0)
        .filter(v => v > 0);
      const avgP95 = p95Values.length > 0 ? p95Values.reduce((a, b) => a + b, 0) / p95Values.length : 0;
      return { ...url, avgP95 };
    })
    .filter(url => url.avgP95 > 0)
    .sort((a, b) => b.avgP95 - a.avgP95)
    .slice(0, 20);

  // Get top URLs with 4xx errors
  const urlsWith4xx = Array.from(allUrls.values())
    .map(url => {
      const total4xx = runs.reduce((sum, run) => sum + (url.byRun[run.id]?.error_4xx_count || 0), 0);
      return { ...url, total4xx };
    })
    .filter(url => url.total4xx > 0)
    .sort((a, b) => b.total4xx - a.total4xx)
    .slice(0, 20);

  // Get top URLs with 5xx errors
  const urlsWith5xx = Array.from(allUrls.values())
    .map(url => {
      const total5xx = runs.reduce((sum, run) => sum + (url.byRun[run.id]?.error_5xx_count || 0), 0);
      return { ...url, total5xx };
    })
    .filter(url => url.total5xx > 0)
    .sort((a, b) => b.total5xx - a.total5xx)
    .slice(0, 20);

  // Build HTML sections
  let html = '';

  // Slowest URLs section
  html += `
    <h2 class="section-title" style="margin-top: 40px;">📉 Top Slowest URLs (by p95 Response Time)</h2>
    ${urlsWithP95.length === 0 ?
      '<div style="color: var(--text-secondary); padding: 20px; background: var(--card-background); border-radius: 8px; box-shadow: var(--shadow);">No slow URLs detected.</div>' :
      `<div class="metrics-table">
        <table>
          <thead>
            <tr>
              <th style="min-width: 80px;">Method</th>
              <th style="min-width: 300px;">URL</th>
              ${runs.map((run, idx) => `<th>p95 ${idx === 0 ? '(Latest)' : `(Run ${idx + 1})`}</th>`).join('')}
              <th>Avg p95</th>
            </tr>
          </thead>
          <tbody>
            ${urlsWithP95.map((url, idx) => `
              <tr class="${idx >= 5 ? 'url-row-hidden' : ''}" data-section="slowest">
                <td><span style="background: #dbeafe; color: #1e40af; padding: 4px 8px; border-radius: 4px; font-size: 0.85em; font-weight: 600;">${url.method}</span></td>
                <td style="font-family: monospace; font-size: 0.9em; word-break: break-all;">${url.name}</td>
                ${runs.map(run => {
                  const metric = url.byRun[run.id];
                  const p95 = metric?.p95_response_time;
                  return `<td>${p95 ? p95.toFixed(2) + ' ms' : '-'}</td>`;
                }).join('')}
                <td><strong>${url.avgP95.toFixed(2)} ms</strong></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      ${urlsWithP95.length > 5 ? `
        <div style="text-align: center; padding: 1rem;">
          <button class="show-more-btn" onclick="toggleUrlRows('slowest')" id="slowest-btn" style="padding: 8px 16px; background: var(--primary); color: #ffffff; border: none; border-radius: 6px; cursor: pointer; font-size: 14px; font-weight: 600; box-shadow: var(--shadow-sm);">
            Show More (${urlsWithP95.length - 5} more)
          </button>
        </div>
      ` : ''}`
    }
  `;

  // 4xx errors section
  html += `
    <h2 class="section-title" style="margin-top: 40px;">⚠️ Top URLs with 4xx Errors</h2>
    ${urlsWith4xx.length === 0 ?
      '<div style="color: var(--text-secondary); padding: 20px; background: var(--card-background); border-radius: 8px; box-shadow: var(--shadow);">No 4xx errors detected.</div>' :
      `<div class="metrics-table">
        <table>
          <thead>
            <tr>
              <th style="min-width: 80px;">Method</th>
              <th style="min-width: 300px;">URL</th>
              ${runs.map((run, idx) => `<th>4xx ${idx === 0 ? '(Latest)' : `(Run ${idx + 1})`}</th>`).join('')}
              <th>Total 4xx</th>
            </tr>
          </thead>
          <tbody>
            ${urlsWith4xx.map((url, idx) => `
              <tr class="${idx >= 5 ? 'url-row-hidden' : ''}" data-section="4xx">
                <td><span style="background: #dbeafe; color: #1e40af; padding: 4px 8px; border-radius: 4px; font-size: 0.85em; font-weight: 600;">${url.method}</span></td>
                <td style="font-family: monospace; font-size: 0.9em; word-break: break-all;">${url.name}</td>
                ${runs.map(run => {
                  const metric = url.byRun[run.id];
                  const count = metric?.error_4xx_count || 0;
                  return `<td>${count > 0 ? `<span style="color: var(--warning-color); font-weight: 600;">${count}</span>` : '-'}</td>`;
                }).join('')}
                <td><strong style="color: var(--warning-color);">${url.total4xx}</strong></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      ${urlsWith4xx.length > 5 ? `
        <div style="text-align: center; padding: 1rem;">
          <button class="show-more-btn" onclick="toggleUrlRows('4xx')" id="4xx-btn" style="padding: 8px 16px; background: var(--primary); color: #ffffff; border: none; border-radius: 6px; cursor: pointer; font-size: 14px; font-weight: 600; box-shadow: var(--shadow-sm);">
            Show More (${urlsWith4xx.length - 5} more)
          </button>
        </div>
      ` : ''}`
    }
  `;

  // 5xx errors section
  html += `
    <h2 class="section-title" style="margin-top: 40px;">🔴 Top URLs with 5xx Errors</h2>
    ${urlsWith5xx.length === 0 ?
      '<div style="color: var(--text-secondary); padding: 20px; background: var(--card-background); border-radius: 8px; box-shadow: var(--shadow);">No 5xx errors detected.</div>' :
      `<div class="metrics-table">
        <table>
          <thead>
            <tr>
              <th style="min-width: 80px;">Method</th>
              <th style="min-width: 300px;">URL</th>
              ${runs.map((run, idx) => `<th>5xx ${idx === 0 ? '(Latest)' : `(Run ${idx + 1})`}</th>`).join('')}
              <th>Total 5xx</th>
            </tr>
          </thead>
          <tbody>
            ${urlsWith5xx.map((url, idx) => `
              <tr class="${idx >= 5 ? 'url-row-hidden' : ''}" data-section="5xx">
                <td><span style="background: #dbeafe; color: #1e40af; padding: 4px 8px; border-radius: 4px; font-size: 0.85em; font-weight: 600;">${url.method}</span></td>
                <td style="font-family: monospace; font-size: 0.9em; word-break: break-all;">${url.name}</td>
                ${runs.map(run => {
                  const metric = url.byRun[run.id];
                  const count = metric?.error_5xx_count || 0;
                  return `<td>${count > 0 ? `<span style="color: var(--error-color); font-weight: 600;">${count}</span>` : '-'}</td>`;
                }).join('')}
                <td><strong style="color: var(--error-color);">${url.total5xx}</strong></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      ${urlsWith5xx.length > 5 ? `
        <div style="text-align: center; padding: 1rem;">
          <button class="show-more-btn" onclick="toggleUrlRows('5xx')" id="5xx-btn" style="padding: 8px 16px; background: var(--primary); color: #ffffff; border: none; border-radius: 6px; cursor: pointer; font-size: 14px; font-weight: 600; box-shadow: var(--shadow-sm);">
            Show More (${urlsWith5xx.length - 5} more)
          </button>
        </div>
      ` : ''}`
    }
  `;

  // Add toggle script
  html += `
    <script>
      // Toggle URL rows visibility
      function toggleUrlRows(section) {
        const rows = document.querySelectorAll('tr[data-section="' + section + '"]');
        const btn = document.getElementById(section + '-btn');
        const hiddenRows = Array.from(rows).filter((_, idx) => idx >= 5);

        const isHidden = hiddenRows[0]?.classList.contains('url-row-hidden');

        hiddenRows.forEach(row => {
          if (isHidden) {
            row.classList.remove('url-row-hidden');
          } else {
            row.classList.add('url-row-hidden');
          }
        });

        // Update button text
        if (isHidden) {
          btn.textContent = 'Show Less';
        } else {
          const count = hiddenRows.length;
          btn.textContent = 'Show More (' + count + ' more)';
        }
      }
    </script>
    <style>
      .url-row-hidden {
        display: none;
      }
      .show-more-btn {
        transition: all 0.2s ease;
      }
      .show-more-btn:hover {
        background: var(--primary-dark) !important;
        transform: translateY(-1px);
        box-shadow: var(--shadow-md) !important;
      }
      .show-more-btn:active {
        transform: translateY(0);
      }
    </style>
  `;

  return html;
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

  // Increment helper for ranking
  Handlebars.registerHelper('inc', function(value) {
    return parseInt(value) + 1;
  });

  // Format number with precision
  Handlebars.registerHelper('formatNumber', function(value, precision) {
    if (value === undefined || value === null) return 'N/A';
    if (typeof value !== 'number') return value;
    const digits = precision !== undefined ? precision : 2;
    return value.toFixed(digits);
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
}

export {
  renderComparisonReport,
  prepareComparisonData,
  calculateTrends,
  generateUrlMetricsSectionsHTML
};
