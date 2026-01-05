#!/usr/bin/env node
/**
 * Process k6 JSON metrics output to extract time-series data
 * Usage: node process-metrics.js metrics.json summary.json
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

async function processMetrics(metricsFile, summaryFile) {
  console.log('Processing k6 metrics for time-series data...');

  // Read summary to get test duration
  const summary = JSON.parse(fs.readFileSync(summaryFile, 'utf-8'));
  const durationMs = summary.state.testRunDurationMs || 0;
  const durationSec = Math.ceil(durationMs / 1000);

  // Initialize time buckets (1 second intervals)
  const timeBuckets = {};
  for (let i = 0; i <= durationSec; i++) {
    timeBuckets[i] = {
      time: i,
      requests: 0,
      vus: 0,
      responseTime: []
    };
  }

  // Read metrics.json line by line (it's NDJSON format)
  const fileStream = fs.createReadStream(metricsFile);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let lineCount = 0;
  let testStartTime = null;

  for await (const line of rl) {
    if (!line.trim()) continue;

    try {
      const metric = JSON.parse(line);
      lineCount++;

      // Skip Metric definitions, only process Points
      if (metric.type !== 'Point') continue;

      // Parse timestamp (ISO format like "2026-01-05T12:14:00.158609+05:30")
      const timestamp = new Date(metric.data?.time);
      if (!timestamp || isNaN(timestamp.getTime())) continue;

      // Set start time from first data point
      if (!testStartTime) {
        testStartTime = timestamp;
      }

      // Calculate seconds elapsed since test start
      const elapsedMs = timestamp.getTime() - testStartTime.getTime();
      const timeSeconds = Math.floor(elapsedMs / 1000);

      // Skip if outside our time range
      if (timeSeconds < 0 || timeSeconds > durationSec) continue;

      // Ensure bucket exists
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

  console.log(`Processed ${lineCount} metric data points`);

  // Calculate request rate per second
  const timeSeriesData = Object.values(timeBuckets).map(bucket => {
    const avgResponseTime = bucket.responseTime.length > 0
      ? bucket.responseTime.reduce((a, b) => a + b, 0) / bucket.responseTime.length
      : 0;

    return {
      time: bucket.time,
      requestRate: bucket.requests, // requests per second
      vus: bucket.vus,
      avgResponseTime: avgResponseTime
    };
  });

  // Write processed data
  const outputFile = path.join(path.dirname(metricsFile), 'metrics-processed.json');
  fs.writeFileSync(
    outputFile,
    JSON.stringify({
      durationSeconds: durationSec,
      timeSeries: timeSeriesData
    }, null, 2)
  );

  console.log(`✅ Time-series data written to: ${outputFile}`);
  console.log(`   - Duration: ${durationSec} seconds`);
  console.log(`   - Data points: ${timeSeriesData.length}`);

  return outputFile;
}

// Main execution
const args = process.argv.slice(2);
if (args.length < 2) {
  console.error('Usage: node process-metrics.js <metrics.json> <summary.json>');
  process.exit(1);
}

const metricsFile = path.resolve(args[0]);
const summaryFile = path.resolve(args[1]);

if (!fs.existsSync(metricsFile)) {
  console.error(`Error: Metrics file not found: ${metricsFile}`);
  console.error('\nTo generate metrics, run k6 with JSON output:');
  console.error('  k6 run test.js --out json=metrics.json');
  process.exit(1);
}

if (!fs.existsSync(summaryFile)) {
  console.error(`Error: Summary file not found: ${summaryFile}`);
  process.exit(1);
}

processMetrics(metricsFile, summaryFile)
  .then(() => process.exit(0))
  .catch(err => {
    console.error('Error processing metrics:', err);
    process.exit(1);
  });
