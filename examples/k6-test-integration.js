/**
 * Example k6 test with integrated k6-html-reporter
 *
 * Copy this content to your k6 test file or use as a reference
 */

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { htmlReport } from '../dist/index.js';  // or 'k6-html-reporter' after npm install

// Test configuration
export const options = {
  stages: [
    { duration: '15s', target: 20 }
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests must complete below 500ms
    http_req_failed: ['rate<0.1'],    // Error rate must be below 10%
  }
};

// Test execution
export default function () {
  // Group 1: Public Endpoints
  group('Public Endpoints', function () {
    const mainPageRes = http.get('https://httpbin.test.k6.io/get');
    check(mainPageRes, {
      'status is 200': (r) => r.status === 200
    });
  });

  sleep(1);

  // Group 2: User API
  group('User API', function () {
    const userRes = http.get('https://httpbin.test.k6.io/delay/1', {
      tags: { name: 'API - Get User (with delay)' },
    });
    check(userRes, {
      'status is 200': (r) => r.status === 200
    });

    sleep(0.5);

    const notFoundRes = http.get('https://httpbin.test.k6.io/status/404', {
      tags: { name: 'API - Not Found Endpoint' }
    });
    check(notFoundRes, {
      'status is 404': (r) => r.status === 404
    });
  });

  sleep(1);
}

// Generate HTML report at the end of the test
export function handleSummary(data) {
  return {
    // Standard JSON output for programmatic processing
    'summary.json': JSON.stringify(data),

    // Enhanced HTML report with interactive charts
    'report.html': htmlReport(data, {
      title: 'k6 Load Test - API Performance',
      metadata: {
        environment: 'test',
        testDescription: 'Testing httpbin.test.k6.io endpoints'
      }
    })
  };
}
