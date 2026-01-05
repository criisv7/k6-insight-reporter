/**
 * Basic usage example for k6-html-reporter
 * This demonstrates how to generate a report from k6 test data
 */

const { htmlReport } = require('../src/index');
const fs = require('fs');
const path = require('path');

// Load k6 test data
const k6DataPath = path.join(__dirname, '../../k6-test/summary.json');
const k6Data = JSON.parse(fs.readFileSync(k6DataPath, 'utf-8'));

console.log('Generating k6 HTML report...\n');

try {
  // Generate report with basic options
  const report = htmlReport(k6Data, {
    title: 'k6 Load Test - API Performance',
    metadata: {
      environment: 'staging',
      gitCommit: 'a1b2c3d4e5f',
      gitBranch: 'main',
      buildNumber: '123'
    }
  });

  // Save report to file
  const outputPath = path.join(__dirname, '../test-report.html');
  fs.writeFileSync(outputPath, report);

  console.log('✓ Report generated successfully!');
  console.log(`  Output: ${outputPath}`);
  console.log('\nOpen the file in your browser to view the report.');

} catch (error) {
  console.error('✗ Error generating report:', error.message);
  console.error(error.stack);
  process.exit(1);
}
