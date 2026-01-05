const { processK6Data } = require('./src/core/data-processor');
const fs = require('fs');

// Load the summary.json
const k6Data = JSON.parse(fs.readFileSync('../k6-test/summary.json', 'utf-8'));

console.log('=== K6 Data Structure ===');
console.log('Metrics keys:', Object.keys(k6Data.metrics || {}).slice(0, 5));
console.log('Root group structure:', {
  hasGroups: !!k6Data.root_group?.groups,
  groupsIsArray: Array.isArray(k6Data.root_group?.groups),
  groupsCount: k6Data.root_group?.groups?.length || Object.keys(k6Data.root_group?.groups || {}).length
});

console.log('\n=== Processing Data ===');
const processed = processK6Data(k6Data, {
  timestamp: new Date().toISOString(),
  testName: 'Debug Test',
  environment: 'test'
});

console.log('\n=== Processed Results ===');
console.log('Key Metrics:');
console.log('  Avg Response Time:', processed.keyMetrics.avgResponseTime);
console.log('  p95 Response Time:', processed.keyMetrics.p95ResponseTime);
console.log('  Total Requests:', processed.keyMetrics.totalRequests);
console.log('  Request Rate:', processed.keyMetrics.requestRate);
console.log('  Checks Passed:', processed.keyMetrics.checksPassed);
console.log('  Checks Failed:', processed.keyMetrics.checksFailed);
console.log('  Checks Pass Rate:', processed.keyMetrics.checksPassRate);

console.log('\nGroups:');
processed.groups.forEach(g => {
  console.log(`  - ${g.name}: ${g.totalPasses} passed, ${g.totalFails} failed`);
  g.checks.forEach(c => {
    console.log(`    * ${c.name}: ${c.passes} passed, ${c.fails} failed`);
  });
});

console.log('\nStatus:', processed.status);
console.log('Grade:', processed.performanceGrade);
