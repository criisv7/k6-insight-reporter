/**
 * URL Metrics Parser for k6 detailed JSON output
 * Parses k6's --out json output to extract per-URL metrics
 */

import fs from 'fs';
import readline from 'readline';

/**
 * Parse k6 detailed JSON output to extract per-URL metrics
 * @param {string} jsonFilePath - Path to k6's detailed JSON output
 * @returns {Promise<Object>} URL metrics grouped by URL
 */
export async function parseUrlMetrics(jsonFilePath) {
  if (!fs.existsSync(jsonFilePath)) {
    throw new Error(`Detailed JSON file not found: ${jsonFilePath}`);
  }

  const urlData = new Map();

  const fileStream = fs.createReadStream(jsonFilePath);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  for await (const line of rl) {
    try {
      const entry = JSON.parse(line);

      // Only process Point data (actual metric values)
      if (entry.type !== 'Point') continue;

      const { metric, data } = entry;
      const { tags, value, time } = data;

      // Only process HTTP request metrics
      if (!tags || !tags.url) continue;

      const url = tags.url;
      const status = tags.status;
      const method = tags.method || 'GET';
      const name = tags.name || url;

      // Use URL as the grouping key (not name)
      // But keep name for display purposes
      const groupKey = url;

      // Initialize URL data if not exists
      if (!urlData.has(groupKey)) {
        urlData.set(groupKey, {
          url: groupKey,
          name: name !== groupKey ? name : url,  // Use name if different from URL
          method,
          requests: [],
          durations: [],
          statuses: {},
          errors: {
            '4xx': 0,
            '5xx': 0,
            total: 0
          }
        });
      }

      const urlMetrics = urlData.get(groupKey);

      // Track HTTP request
      if (metric === 'http_reqs') {
        urlMetrics.requests.push({
          time,
          status,
          method
        });

        // Count status codes
        if (!urlMetrics.statuses[status]) {
          urlMetrics.statuses[status] = 0;
        }
        urlMetrics.statuses[status]++;

        // Track errors
        const statusCode = parseInt(status);
        if (statusCode >= 400 && statusCode < 500) {
          urlMetrics.errors['4xx']++;
          urlMetrics.errors.total++;
        } else if (statusCode >= 500) {
          urlMetrics.errors['5xx']++;
          urlMetrics.errors.total++;
        }
      }

      // Track response times
      if (metric === 'http_req_duration') {
        urlMetrics.durations.push(value);
      }
    } catch (error) {
      // Skip invalid JSON lines
      continue;
    }
  }

  // Calculate statistics for each URL
  return calculateUrlStatistics(urlData);
}

/**
 * Calculate statistics for each URL
 */
function calculateUrlStatistics(urlData) {
  const urls = [];

  for (const [url, data] of urlData) {
    const { durations, requests, statuses, errors, name, method } = data;

    if (durations.length === 0) continue;

    // Sort durations for percentile calculations
    const sortedDurations = [...durations].sort((a, b) => a - b);

    // Calculate percentiles
    const p50 = percentile(sortedDurations, 50);
    const p75 = percentile(sortedDurations, 75);
    const p90 = percentile(sortedDurations, 90);
    const p95 = percentile(sortedDurations, 95);
    const p99 = percentile(sortedDurations, 99);

    // Calculate average
    const avg = durations.reduce((sum, d) => sum + d, 0) / durations.length;
    const min = sortedDurations[0];
    const max = sortedDurations[sortedDurations.length - 1];

    // Calculate error rate
    const totalRequests = requests.length;
    const errorRate = totalRequests > 0 ? (errors.total / totalRequests) * 100 : 0;

    urls.push({
      url,
      name,
      method,
      totalRequests,
      responseTime: {
        avg: parseFloat(avg.toFixed(2)),
        min: parseFloat(min.toFixed(2)),
        max: parseFloat(max.toFixed(2)),
        p50: parseFloat(p50.toFixed(2)),
        p75: parseFloat(p75.toFixed(2)),
        p90: parseFloat(p90.toFixed(2)),
        p95: parseFloat(p95.toFixed(2)),
        p99: parseFloat(p99.toFixed(2))
      },
      statuses,
      errors: {
        '4xx': errors['4xx'],
        '5xx': errors['5xx'],
        total: errors.total,
        rate: parseFloat(errorRate.toFixed(2))
      }
    });
  }

  // Sort URLs by p95 response time (slowest first)
  const urlsSortedByLatency = [...urls].sort((a, b) => b.responseTime.p95 - a.responseTime.p95);

  // Sort URLs by 4xx errors
  const urlsWith4xx = urls
    .filter(u => u.errors['4xx'] > 0)
    .sort((a, b) => b.errors['4xx'] - a.errors['4xx']);

  // Sort URLs by 5xx errors
  const urlsWith5xx = urls
    .filter(u => u.errors['5xx'] > 0)
    .sort((a, b) => b.errors['5xx'] - a.errors['5xx']);

  return {
    urls: urlsSortedByLatency, // Already sorted by latency
    urlsWith4xx,
    urlsWith5xx,
    summary: {
      totalUrls: urls.length,
      totalRequests: urls.reduce((sum, u) => sum + u.totalRequests, 0),
      urlsWithErrors: urls.filter(u => u.errors.total > 0).length,
      urlsWith4xx: urlsWith4xx.length,
      urlsWith5xx: urlsWith5xx.length
    }
  };
}

/**
 * Calculate percentile from sorted array
 */
function percentile(sortedArray, p) {
  if (sortedArray.length === 0) return 0;

  const index = (p / 100) * (sortedArray.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  const weight = index - lower;

  if (lower === upper) {
    return sortedArray[lower];
  }

  return sortedArray[lower] * (1 - weight) + sortedArray[upper] * weight;
}

/**
 * Get top N slowest URLs
 */
export function getTopSlowestUrls(urlMetrics, n = 10) {
  return [...urlMetrics.urls]
    .sort((a, b) => b.responseTime.p95 - a.responseTime.p95)
    .slice(0, n);
}

/**
 * Get URLs with 4xx errors
 */
export function getUrlsWith4xxErrors(urlMetrics) {
  return urlMetrics.urls
    .filter(u => u.errors['4xx'] > 0)
    .sort((a, b) => b.errors['4xx'] - a.errors['4xx']);
}

/**
 * Get URLs with 5xx errors
 */
export function getUrlsWith5xxErrors(urlMetrics) {
  return urlMetrics.urls
    .filter(u => u.errors['5xx'] > 0)
    .sort((a, b) => b.errors['5xx'] - a.errors['5xx']);
}

/**
 * Get URLs with highest error rates
 */
export function getUrlsWithHighestErrorRates(urlMetrics, n = 10) {
  return [...urlMetrics.urls]
    .filter(u => u.errors.total > 0)
    .sort((a, b) => b.errors.rate - a.errors.rate)
    .slice(0, n);
}
