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

const fs = require('fs');
const path = require('path');
const readline = require('readline');

/**
 * Process k6 NDJSON metrics to extract time-series data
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
 * Inject time-series chart into HTML report
 */
function enhanceReport(htmlContent, chartConfig) {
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

    // Generate chart config
    const chartConfig = createRequestRateTrendConfig(timeSeriesData);

    if (!chartConfig) {
      console.log('  ⚠️  No time-series data available, skipping enhancement');
      return;
    }

    // Read HTML report
    const htmlContent = fs.readFileSync(reportFile, 'utf-8');

    // Enhance report with time-series
    const enhancedHtml = enhanceReport(htmlContent, chartConfig);

    // Write enhanced report
    fs.writeFileSync(reportFile, enhancedHtml);

    console.log(`  ✓ Report enhanced with time-series chart`);
    console.log(`     Duration: ${timeSeriesData.durationSeconds}s, Data points: ${timeSeriesData.timeSeries.length}`);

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
