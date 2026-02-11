/**
 * Time-Series Parser for k6 detailed JSON output
 * Extracts time-series metrics for request rate and VU trends
 */

import fs from 'fs';
import readline from 'readline';

/**
 * Parse k6 NDJSON output to extract time-series metrics
 * @param {string} jsonFilePath - Path to k6's --out json output
 * @returns {Promise<Object>} Time-series data for charts
 */
export async function parseTimeSeriesMetrics(jsonFilePath) {
  if (!fs.existsSync(jsonFilePath)) {
    throw new Error(`Metrics file not found: ${jsonFilePath}`);
  }

  const fileStream = fs.createReadStream(jsonFilePath);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  // Track time-series data
  const timeSeriesMap = new Map();
  let testStartTime = null;
  let testEndTime = null;

  for await (const line of rl) {
    if (!line.trim()) continue;

    try {
      const metric = JSON.parse(line);

      // Skip non-Point types
      if (metric.type !== 'Point') continue;

      const timestamp = metric.data?.time;
      if (!timestamp) continue;

      // Track test duration
      const time = new Date(timestamp).getTime();
      if (!testStartTime || time < testStartTime) {
        testStartTime = time;
      }
      if (!testEndTime || time > testEndTime) {
        testEndTime = time;
      }

      // Aggregate metrics by second
      const timeKey = Math.floor(time / 1000) * 1000;

      if (!timeSeriesMap.has(timeKey)) {
        timeSeriesMap.set(timeKey, {
          timestamp: timeKey,
          requests: 0,
          vus: 0,
          vuSamples: 0
        });
      }

      const dataPoint = timeSeriesMap.get(timeKey);

      // Track HTTP requests
      if (metric.metric === 'http_reqs') {
        dataPoint.requests++;
      }

      // Track VUs (virtual users)
      if (metric.metric === 'vus' && metric.data?.value != null) {
        dataPoint.vus += metric.data.value;
        dataPoint.vuSamples++;
      }
    } catch (e) {
      // Skip invalid JSON lines
    }
  }

  // Convert map to sorted array
  const timeSeries = Array.from(timeSeriesMap.values())
    .map(point => ({
      timestamp: point.timestamp,
      time: new Date(point.timestamp).toISOString(),
      requests: point.requests,
      requestRate: point.requests,  // Requests per second (already counted per second)
      vus: point.vuSamples > 0 ? Math.round(point.vus / point.vuSamples) : 0
    }))
    .sort((a, b) => a.timestamp - b.timestamp);

  // Calculate test duration in seconds
  const durationMs = testEndTime - testStartTime;
  const durationSeconds = Math.ceil(durationMs / 1000);

  return {
    timeSeries,
    duration: {
      startTime: testStartTime,
      endTime: testEndTime,
      durationMs,
      durationSeconds
    },
    summary: {
      totalDataPoints: timeSeries.length,
      avgRequestRate: timeSeries.length > 0
        ? Math.round(timeSeries.reduce((sum, p) => sum + p.requests, 0) / timeSeries.length)
        : 0,
      maxVUs: timeSeries.length > 0
        ? Math.max(...timeSeries.map(p => p.vus))
        : 0
    }
  };
}

/**
 * Generate Chart.js configuration for request rate trend
 * @param {Object} timeSeriesData - Parsed time-series data
 * @returns {Object} Chart.js config
 */
export function createRequestRateTrendConfig(timeSeriesData) {
  if (!timeSeriesData || !timeSeriesData.timeSeries || timeSeriesData.timeSeries.length === 0) {
    return null;
  }

  const { timeSeries, duration } = timeSeriesData;

  // Format labels (relative time in seconds)
  const labels = timeSeries.map((_, idx) => `${idx}s`);

  return {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Requests/sec',
          data: timeSeries.map(p => p.requests),
          borderColor: 'rgb(75, 192, 192)',
          backgroundColor: 'rgba(75, 192, 192, 0.2)',
          borderWidth: 2,
          fill: true,
          tension: 0.3,
          yAxisID: 'y-requests'
        },
        {
          label: 'Virtual Users',
          data: timeSeries.map(p => p.vus),
          borderColor: 'rgb(255, 159, 64)',
          backgroundColor: 'rgba(255, 159, 64, 0.2)',
          borderWidth: 2,
          fill: true,
          tension: 0.3,
          yAxisID: 'y-vus'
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
          text: `Test Duration: ${duration.durationSeconds}s`,
          font: { size: 14 }
        },
        legend: {
          display: true,
          position: 'top'
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const label = context.dataset.label || '';
              const value = context.parsed.y;
              return `${label}: ${value}`;
            }
          }
        }
      },
      scales: {
        x: {
          title: {
            display: true,
            text: 'Time (seconds)'
          },
          grid: {
            display: true,
            color: 'rgba(0, 0, 0, 0.05)'
          }
        },
        'y-requests': {
          type: 'linear',
          position: 'left',
          title: {
            display: true,
            text: 'Requests per Second'
          },
          grid: {
            display: true,
            color: 'rgba(75, 192, 192, 0.1)'
          },
          ticks: {
            beginAtZero: true
          }
        },
        'y-vus': {
          type: 'linear',
          position: 'right',
          title: {
            display: true,
            text: 'Virtual Users'
          },
          grid: {
            display: false
          },
          ticks: {
            beginAtZero: true
          }
        }
      }
    }
  };
}
