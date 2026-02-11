#!/usr/bin/env node
/**
 * Enhance HTML report with time-series data
 *
 * Usage: node enhance-report.js report.html metrics.json
 *
 * This script:
 * 1. Reads NDJSON metrics from k6 JSON output
 * 2. Processes time-series data (request rate, VUs over time)
 * 3. Injects time-series chart into existing HTML report
 * 4. Preserves all existing report content
 */

import fs from 'fs';
import path from 'path';
import readline from 'readline';

/**
 * Process k6 JSON metrics to extract time-series data
 */
async function processTimeSeriesMetrics(metricsFile) {
  console.log('  📊 Processing time-series metrics...');

  // Read metrics.json line by line (NDJSON format)
  const fileStream = fs.createReadStream(metricsFile);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let testStartTime = null;
  let testEndTime = null;
  const timeBuckets = {};

  for await (const line of rl) {
    if (!line.trim()) continue;

    try {
      const metric = JSON.parse(line);

      // Skip Metric definitions, only process Points
      if (metric.type !== 'Point') continue;

      // Parse timestamp
      const timestamp = new Date(metric.data?.time);
      if (!timestamp || isNaN(timestamp.getTime())) continue;

      // Track test start and end times
      if (!testStartTime || timestamp < testStartTime) {
        testStartTime = timestamp;
      }
      if (!testEndTime || timestamp > testEndTime) {
        testEndTime = timestamp;
      }

      // Calculate seconds elapsed since test start
      const elapsedMs = timestamp.getTime() - testStartTime.getTime();
      const timeSeconds = Math.floor(elapsedMs / 1000);

      // Initialize bucket if needed
      if (!timeBuckets[timeSeconds]) {
        timeBuckets[timeSeconds] = {
          time: timeSeconds,
          requests: 0,
          vus: 0,
          responseTime: []
        };
      }

      // Track HTTP requests
      if (metric.metric === 'http_reqs') {
        timeBuckets[timeSeconds].requests++;
      }

      // Track response times
      if (metric.metric === 'http_req_duration') {
        timeBuckets[timeSeconds].responseTime.push(metric.data.value || 0);
      }

      // Track VUs
      if (metric.metric === 'vus') {
        timeBuckets[timeSeconds].vus = Math.max(
          timeBuckets[timeSeconds].vus,
          metric.data.value || 0
        );
      }
    } catch (e) {
      // Skip invalid JSON lines
    }
  }

  // Calculate duration
  const durationMs = testEndTime ? (testEndTime.getTime() - testStartTime.getTime()) : 0;
  const durationSec = Math.ceil(durationMs / 1000);

  // Fill in missing time buckets (for smooth line charts)
  for (let i = 0; i <= durationSec; i++) {
    if (!timeBuckets[i]) {
      timeBuckets[i] = {
        time: i,
        requests: 0,
        vus: 0,
        responseTime: []
      };
    }
  }

  // Convert to array and calculate averages
  const timeSeriesData = Object.values(timeBuckets)
    .sort((a, b) => a.time - b.time)
    .map(bucket => {
      const avgResponseTime = bucket.responseTime.length > 0
        ? bucket.responseTime.reduce((a, b) => a + b, 0) / bucket.responseTime.length
        : 0;

      return {
        time: bucket.time,
        requestRate: bucket.requests,
        vus: bucket.vus,
        avgResponseTime: avgResponseTime
      };
    });

  console.log(`     ✓ Processed ${timeSeriesData.length} time buckets`);

  return {
    durationSeconds: durationSec,
    timeSeries: timeSeriesData
  };
}

/**
 * Process URL-level metrics from k6 NDJSON output
 */
async function processUrlMetrics(metricsFile) {
  console.log('  🔗 Processing URL-level metrics...');

  const fileStream = fs.createReadStream(metricsFile);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  // Store metrics grouped by URL
  const urlData = {};

  for await (const line of rl) {
    if (!line.trim()) continue;

    try {
      const metric = JSON.parse(line);

      // Skip non-Point types
      if (metric.type !== 'Point') continue;

      // Extract URL from tags (k6 uses 'name' tag for URL labels)
      const urlName = metric.data?.tags?.name;
      if (!urlName) continue;

      // Initialize URL data structure
      if (!urlData[urlName]) {
        urlData[urlName] = {
          url: urlName,
          requests: 0,
          durations: [],
          status4xx: 0,
          status5xx: 0
        };
      }

      // Track HTTP request counts
      if (metric.metric === 'http_reqs') {
        urlData[urlName].requests++;
      }

      // Track response times
      if (metric.metric === 'http_req_duration' && metric.data?.value != null) {
        urlData[urlName].durations.push(metric.data.value);
      }

      // Track error status codes
      if (metric.metric === 'http_reqs' && metric.data?.tags?.status) {
        const status = parseInt(metric.data.tags.status);
        if (status >= 400 && status < 500) {
          urlData[urlName].status4xx++;
        } else if (status >= 500) {
          urlData[urlName].status5xx++;
        }
      }
    } catch (e) {
      // Skip invalid JSON lines
    }
  }

  // Calculate statistics for each URL
  const urlMetrics = Object.values(urlData).map(data => {
    if (data.durations.length === 0) {
      return {
        url: data.url,
        requests: data.requests,
        avg: 0,
        p50: 0,
        p90: 0,
        p95: 0,
        p99: 0,
        max: 0,
        status4xx: data.status4xx,
        status5xx: data.status5xx
      };
    }

    // Sort durations for percentile calculation
    const sorted = data.durations.sort((a, b) => a - b);
    const len = sorted.length;

    const avg = sorted.reduce((a, b) => a + b, 0) / len;
    const p50 = sorted[Math.floor(len * 0.50)];
    const p90 = sorted[Math.floor(len * 0.90)];
    const p95 = sorted[Math.floor(len * 0.95)];
    const p99 = sorted[Math.floor(len * 0.99)];
    const max = sorted[len - 1];

    return {
      url: data.url,
      requests: data.requests,
      avg: parseFloat(avg.toFixed(2)),
      p50: parseFloat(p50.toFixed(2)),
      p90: parseFloat(p90.toFixed(2)),
      p95: parseFloat(p95.toFixed(2)),
      p99: parseFloat(p99.toFixed(2)),
      max: parseFloat(max.toFixed(2)),
      status4xx: data.status4xx,
      status5xx: data.status5xx
    };
  });

  console.log(`     ✓ Processed ${urlMetrics.length} unique URLs`);

  return urlMetrics;
}

/**
 * Generate request rate trend chart config
 */
function createRequestRateTrendConfig(timeSeriesData) {
  if (!timeSeriesData || !timeSeriesData.timeSeries || timeSeriesData.timeSeries.length === 0) {
    return null;
  }

  const data = timeSeriesData.timeSeries;
  const labels = data.map(d => d.time + 's');
  const requestRates = data.map(d => d.requestRate || 0);
  const vus = data.map(d => d.vus || 0);

  return {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Request Rate (req/s)',
          data: requestRates,
          borderColor: 'rgb(54, 162, 235)',
          backgroundColor: 'rgba(54, 162, 235, 0.1)',
          borderWidth: 2,
          tension: 0.4,
          fill: true,
          yAxisID: 'y'
        },
        {
          label: 'Virtual Users',
          data: vus,
          borderColor: 'rgb(255, 159, 64)',
          backgroundColor: 'rgba(255, 159, 64, 0.1)',
          borderWidth: 2,
          tension: 0.4,
          fill: true,
          yAxisID: 'y1'
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false
      },
      plugins: {
        title: {
          display: true,
          text: 'Request Rate Over Time',
          font: { size: 16, weight: 'bold' }
        },
        legend: {
          display: true,
          position: 'top'
        },
        tooltip: {
          callbacks: {}
        }
      },
      scales: {
        x: {
          title: {
            display: true,
            text: 'Time (seconds)'
          }
        },
        y: {
          type: 'linear',
          display: true,
          position: 'left',
          beginAtZero: true,
          title: {
            display: true,
            text: 'Request Rate (req/s)'
          }
        },
        y1: {
          type: 'linear',
          display: true,
          position: 'right',
          beginAtZero: true,
          title: {
            display: true,
            text: 'Virtual Users'
          },
          grid: {
            drawOnChartArea: false
          }
        }
      }
    }
  };
}

/**
 * Escape HTML special characters
 */
function escapeHtml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}

/**
 * Inject time-series chart and URL metrics into HTML report
 */
function enhanceReport(htmlContent, chartConfig, urlMetrics = null) {
  console.log('  🔧 Injecting time-series chart into report...');

  // Find the chartConfigs object in the HTML
  const chartConfigsRegex = /const chartConfigs = (\{[^;]+\});/s;
  const match = htmlContent.match(chartConfigsRegex);

  if (!match) {
    throw new Error('Could not find chartConfigs in HTML report');
  }

  const existingConfigsStr = match[1];

  // Parse existing chart configs
  let existingConfigs;
  try {
    // Use Function constructor to safely evaluate the object literal
    existingConfigs = new Function('return ' + existingConfigsStr)();
  } catch (e) {
    throw new Error('Could not parse existing chart configs: ' + e.message);
  }

  // Add time-series chart config
  existingConfigs.requestRateTrend = chartConfig;

  // Stringify new configs (without functions, they'll be reconstructed later)
  const newConfigsStr = JSON.stringify(existingConfigs);

  // Replace chart configs in HTML
  let enhancedHtml = htmlContent.replace(
    chartConfigsRegex,
    `const chartConfigs = ${newConfigsStr};`
  );

  // Check if time-series chart canvas already exists
  if (!enhancedHtml.includes('chart-requestRateTrend')) {
    // Inject canvas element into the charts grid (before metrics section)
    const chartsGridEndRegex = /(<\/div>\s*<\/div>\s*<div class="metrics-section">)/;
    const canvasHtml = `
                <div class="chart-container full-width">
                    <canvas id="chart-requestRateTrend"></canvas>
                </div>
            `;

    enhancedHtml = enhancedHtml.replace(chartsGridEndRegex, canvasHtml + '$1');
    console.log('     ✓ Time-series chart canvas and config injected');
  } else {
    console.log('     ✓ Time-series chart config updated');
  }

  // Inject URL metrics tables if available
  if (urlMetrics && urlMetrics.length > 0) {
    console.log('  🔗 Injecting URL-level metrics...');

    // Sort URLs by p95 response time (descending) for "Top Slowest URLs"
    const slowestUrls = [...urlMetrics].sort((a, b) => b.p95 - a.p95);

    // Filter URLs with 4xx errors
    const urlsWith4xx = urlMetrics.filter(u => u.status4xx > 0)
      .sort((a, b) => b.status4xx - a.status4xx);

    // Filter URLs with 5xx errors
    const urlsWith5xx = urlMetrics.filter(u => u.status5xx > 0)
      .sort((a, b) => b.status5xx - a.status5xx);

    // Generate HTML for slowest URLs table
    const slowestUrlsHtml = slowestUrls.slice(0, 20).map((url, idx) => `
                        <tr class="url-row" data-index="${idx}" style="${idx >= 5 ? 'display: none;' : ''}">
                            <td class="rank-cell">${idx + 1}</td>
                            <td class="url-cell">${escapeHtml(url.url)}</td>
                            <td class="number-cell">${url.requests}</td>
                            <td class="number-cell">${url.avg.toFixed(2)}</td>
                            <td class="number-cell">${url.p50.toFixed(2)}</td>
                            <td class="number-cell">${url.p90.toFixed(2)}</td>
                            <td class="number-cell highlight">${url.p95.toFixed(2)}</td>
                            <td class="number-cell">${url.p99.toFixed(2)}</td>
                            <td class="number-cell">${url.max.toFixed(2)}</td>
                        </tr>`).join('');

    // Generate HTML for 4xx errors table
    const urls4xxHtml = urlsWith4xx.slice(0, 20).map((url, idx) => `
                        <tr class="url-row" data-index="${idx}" style="${idx >= 5 ? 'display: none;' : ''}">
                            <td class="rank-cell">${idx + 1}</td>
                            <td class="url-cell">${escapeHtml(url.url)}</td>
                            <td class="number-cell">${url.requests}</td>
                            <td class="number-cell error">${url.status4xx}</td>
                            <td class="number-cell">${((url.status4xx / url.requests) * 100).toFixed(1)}%</td>
                            <td class="number-cell">${url.avg.toFixed(2)}</td>
                            <td class="number-cell">${url.p95.toFixed(2)}</td>
                            <td class="number-cell">${url.max.toFixed(2)}</td>
                        </tr>`).join('');

    // Generate HTML for 5xx errors table
    const urls5xxHtml = urlsWith5xx.slice(0, 20).map((url, idx) => `
                        <tr class="url-row" data-index="${idx}" style="${idx >= 5 ? 'display: none;' : ''}">
                            <td class="rank-cell">${idx + 1}</td>
                            <td class="url-cell">${escapeHtml(url.url)}</td>
                            <td class="number-cell">${url.requests}</td>
                            <td class="number-cell error">${url.status5xx}</td>
                            <td class="number-cell">${((url.status5xx / url.requests) * 100).toFixed(1)}%</td>
                            <td class="number-cell">${url.avg.toFixed(2)}</td>
                            <td class="number-cell">${url.p95.toFixed(2)}</td>
                            <td class="number-cell">${url.max.toFixed(2)}</td>
                        </tr>`).join('');

    // Replace slowest URLs table body
    enhancedHtml = enhancedHtml.replace(
      /(<table class="metrics-table" id="slowest-urls-table">[\s\S]*?<tbody>)([\s\S]*?)(<\/tbody>)/,
      `$1${slowestUrlsHtml}$3`
    );

    // Handle 4xx errors section
    if (urlsWith4xx.length > 0) {
      const has4xxTable = enhancedHtml.includes('urls-4xx-table');

      if (has4xxTable) {
        // Replace existing table body
        enhancedHtml = enhancedHtml.replace(
          /(<table class="metrics-table" id="urls-4xx-table">[\s\S]*?<tbody>)([\s\S]*?)(<\/tbody>)/,
          `$1${urls4xxHtml}$3`
        );
      } else {
        // Inject entire 4xx section after slowest URLs section
        const section4xxHtml = `
            <h3 class="subsection-title">⚠️ Top URLs with 4xx Errors</h3>
            <div class="table-container">
                <table class="metrics-table" id="urls-4xx-table">
                    <thead>
                        <tr>
                            <th class="rank-header">#</th>
                            <th>URL / Name</th>
                            <th>Requests</th>
                            <th>4xx Count</th>
                            <th>Error Rate</th>
                            <th>Avg (ms)</th>
                            <th>p95 (ms)</th>
                            <th>Max (ms)</th>
                        </tr>
                    </thead>
                    <tbody>${urls4xxHtml}
                    </tbody>
                </table>
                ${urlsWith4xx.length > 5 ? `<div class="show-more-container">
                    <button class="show-more-btn" onclick="toggleUrlRows('urls-4xx-table', 5, 20)" data-expanded="false">
                        <span class="show-more-text">Show More (${Math.min(15, urlsWith4xx.length - 5)} more)</span>
                        <span class="show-less-text" style="display: none;">Show Less</span>
                    </button>
                </div>` : ''}
            </div>
`;
        // Insert after slowest URLs section
        enhancedHtml = enhancedHtml.replace(
          /(<h3 class="subsection-title">📉 Top Slowest URLs[\s\S]*?<\/div>\s*<\/div>)/,
          `$1\n${section4xxHtml}`
        );
      }
    }

    // Handle 5xx errors section
    if (urlsWith5xx.length > 0) {
      const has5xxTable = enhancedHtml.includes('urls-5xx-table');

      if (has5xxTable) {
        // Replace existing table body
        enhancedHtml = enhancedHtml.replace(
          /(<table class="metrics-table" id="urls-5xx-table">[\s\S]*?<tbody>)([\s\S]*?)(<\/tbody>)/,
          `$1${urls5xxHtml}$3`
        );
      } else {
        // Inject entire 5xx section after 4xx section (or slowest URLs if no 4xx)
        const section5xxHtml = `
            <h3 class="subsection-title">🔴 Top URLs with 5xx Errors</h3>
            <div class="table-container">
                <table class="metrics-table" id="urls-5xx-table">
                    <thead>
                        <tr>
                            <th class="rank-header">#</th>
                            <th>URL / Name</th>
                            <th>Requests</th>
                            <th>5xx Count</th>
                            <th>Error Rate</th>
                            <th>Avg (ms)</th>
                            <th>p95 (ms)</th>
                            <th>Max (ms)</th>
                        </tr>
                    </thead>
                    <tbody>${urls5xxHtml}
                    </tbody>
                </table>
                ${urlsWith5xx.length > 5 ? `<div class="show-more-container">
                    <button class="show-more-btn" onclick="toggleUrlRows('urls-5xx-table', 5, 20)" data-expanded="false">
                        <span class="show-more-text">Show More (${Math.min(15, urlsWith5xx.length - 5)} more)</span>
                        <span class="show-less-text" style="display: none;">Show Less</span>
                    </button>
                </div>` : ''}
            </div>
`;
        // Insert after last URL section
        if (enhancedHtml.includes('urls-4xx-table')) {
          enhancedHtml = enhancedHtml.replace(
            /(urls-4xx-table[\s\S]*?<\/div>\s*<\/div>)/,
            `$1\n${section5xxHtml}`
          );
        } else {
          enhancedHtml = enhancedHtml.replace(
            /(<h3 class="subsection-title">📉 Top Slowest URLs[\s\S]*?<\/div>\s*<\/div>)/,
            `$1\n${section5xxHtml}`
          );
        }
      }
    }

    console.log(`     ✓ Injected ${urlMetrics.length} URL metrics`);
    console.log(`        Slowest: ${slowestUrls.length}, 4xx: ${urlsWith4xx.length}, 5xx: ${urlsWith5xx.length}`);
  }

  return enhancedHtml;
}

/**
 * Main execution
 */
async function main() {
  const args = process.argv.slice(2);

  if (args.length < 2) {
    console.error('Usage: node enhance-report.js <report.html> <metrics.json>');
    process.exit(1);
  }

  const reportFile = path.resolve(args[0]);
  const metricsFile = path.resolve(args[1]);

  // Validate files
  if (!fs.existsSync(reportFile)) {
    console.error(`Error: Report file not found: ${reportFile}`);
    process.exit(1);
  }

  if (!fs.existsSync(metricsFile)) {
    console.error(`Error: Metrics file not found: ${metricsFile}`);
    process.exit(1);
  }

  try {
    // Process time-series data
    const timeSeriesData = await processTimeSeriesMetrics(metricsFile);

    // Process URL-level metrics
    const urlMetrics = await processUrlMetrics(metricsFile);

    // Generate chart config
    const chartConfig = createRequestRateTrendConfig(timeSeriesData);

    if (!chartConfig && (!urlMetrics || urlMetrics.length === 0)) {
      console.log('  ⚠️  No time-series or URL data available, skipping enhancement');
      return;
    }

    // Read HTML report
    const htmlContent = fs.readFileSync(reportFile, 'utf-8');

    // Clean up malformed HTML artifact from template engine bug
    // Remove literal "></div> that appears when nested conditionals are mishandled
    const cleanedHtml = htmlContent.replace(/"\s*>\s*<\/div>/g, '');

    // Enhance report with time-series and URL metrics
    const enhancedHtml = enhanceReport(cleanedHtml, chartConfig, urlMetrics);

    // Write enhanced report
    fs.writeFileSync(reportFile, enhancedHtml);

    console.log(`  ✓ Report enhanced successfully`);
    if (timeSeriesData) {
      console.log(`     Duration: ${timeSeriesData.durationSeconds}s, Data points: ${timeSeriesData.timeSeries.length}`);
    }
    if (urlMetrics && urlMetrics.length > 0) {
      console.log(`     URL metrics: ${urlMetrics.length} unique URLs`);
    }

  } catch (error) {
    console.error('Error enhancing report:', error.message);
    process.exit(1);
  }
}

// Run main function
main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
