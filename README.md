# k6 HTML Reporter

A comprehensive HTML reporter for k6 load testing with interactive visualizations, historical tracking, and CI/CD integration.

## Features

### Phase 1 (MVP) - ✅ Complete

- **Interactive Visualizations**: Beautiful Chart.js charts for response times, throughput, error rates, and more
- **Multiple Chart Types**:
  - Time series charts for trend analysis
  - Distribution charts (histograms)
  - Comparison charts (current vs baseline)
  - Gauge charts (doughnut) for pass/fail rates
- **Comprehensive Metrics**: All k6 metrics categorized and displayed (trends, rates, counters, gauges)
- **Test Groups & Checks**: Hierarchical display of test groups with pass/fail rates
- **Performance Grading**: Automatic A-F grade calculation based on response times and error rates
- **Responsive Design**: Mobile-friendly layout that works on all devices
- **Professional Themes**: Clean, modern default theme

### Phase 2 (Planned)

- Historical tracking and trend analysis
- Baseline comparison
- Multi-run comparison charts
- SQLite storage for larger datasets

### Phase 3 (Planned)

- PDF export (via Puppeteer)
- JSON/CSV exports
- CI/CD badges (SVG)
- Status reporters (GitHub Actions, GitLab CI, JUnit XML)
- Webhook notifications

## Installation

```bash
npm install k6-html-reporter
```

## Quick Start

### Method 1: CLI Tool (Recommended)

**Step 1**: Export k6 results as JSON:

```javascript
// test.js
import http from 'k6/http';
import { check } from 'k6';

export default function() {
  const res = http.get('https://test.k6.io');
  check(res, { 'status is 200': (r) => r.status === 200 });
}

export function handleSummary(data) {
  return {
    'summary.json': JSON.stringify(data)
  };
}
```

**Step 2**: Run k6 and generate report:

```bash
# Run k6 test
k6 run test.js

# Generate HTML report
k6-html-reporter summary.json

# Or with custom options
k6-html-reporter summary.json -o report.html -t "My API Test" --env production
```

**Step 3**: Open `report.html` in your browser!

### Method 2: One-Line Command

```bash
k6 run test.js && k6-html-reporter summary.json
```

### Method 3: Node.js Script (Post-Processing)

```javascript
// generate-report.js
const { htmlReport } = require('k6-html-reporter');
const fs = require('fs');

const k6Data = JSON.parse(fs.readFileSync('summary.json', 'utf-8'));
const html = htmlReport(k6Data, {
  title: 'My API Load Test',
  metadata: { environment: 'production' }
});

fs.writeFileSync('report.html', html);
```

```bash
k6 run test.js && node generate-report.js
```

## CLI Options

```bash
k6-html-reporter <input.json> [options]

Arguments:
  input.json              Path to k6 summary.json file (required)

Options:
  -o, --output <file>     Output HTML file path (default: report.html)
  -t, --title <title>     Report title (default: "k6 Performance Report")
  --theme <theme>         Theme: default, dark, minimal (default: default)
  --env <environment>     Environment name (e.g., production, staging)
  --commit <hash>         Git commit hash
  --branch <branch>       Git branch name
  --build <number>        Build number
  -h, --help              Show help message

Examples:
  k6-html-reporter summary.json
  k6-html-reporter summary.json -o my-report.html -t "API Load Test"
  k6-html-reporter summary.json --env production --commit abc123
```

## Configuration Options (Node.js API)

### Basic Options

```javascript
{
  // Report title
  title: 'k6 Performance Report',

  // Theme selection (default, dark, minimal)
  theme: 'default',

  // Custom metadata
  metadata: {
    environment: 'staging',
    gitCommit: 'a1b2c3d',
    gitBranch: 'main',
    buildNumber: '123'
  }
}
```

### Historical Tracking (Phase 2)

```javascript
{
  enableHistory: true,
  historyDir: './.k6-history',
  historyLimit: 100,
  compareToBaseline: true,
  baselineId: 'baseline-prod-v1'
}
```

### Export Options (Phase 3)

```javascript
{
  exports: {
    pdf: './reports/report.pdf',
    json: './reports/data.json',
    csv: './reports/'
  }
}
```

### CI/CD Integration (Phase 3)

```javascript
{
  ci: {
    badges: './badges/',
    status: 'github',  // 'github', 'gitlab', 'junit'
    failOnRegression: true,
    regressionThreshold: 10  // 10% slower = fail
  }
}
```

### Webhook Notifications (Phase 3)

```javascript
{
  webhooks: [
    {
      url: process.env.SLACK_WEBHOOK,
      events: ['test_completed', 'test_failed']
    }
  ]
}
```

## Comparison with benc-uk/k6-reporter

| Feature | benc-uk | k6-html-reporter |
|---------|---------|------------------|
| Interactive Charts | ❌ | ✅ Chart.js |
| Historical Tracking | ❌ | ✅ (Phase 2) |
| Multiple Exports | ❌ | ✅ (Phase 3) |
| CI/CD Integration | ❌ | ✅ (Phase 3) |
| Themes | 3 static | 3+ customizable |
| Baseline Comparison | ❌ | ✅ (Phase 2) |
| Bundle Size | ~4.5KB | ~50-100KB |
| Dependencies | EJS only | Chart.js, Handlebars |

## Visualizations

### Current Run Charts

1. **Response Time Distribution**: Histogram showing distribution of response times
2. **Checks Pass Rate**: Doughnut chart showing passed vs failed checks
3. **Overall Performance**: Gauge showing performance grade
4. **Requests by Group**: Bar chart comparing test groups
5. **HTTP Metrics Breakdown**: Timing breakdown (connecting, TLS, waiting, etc.)
6. **Virtual Users**: VU utilization gauge
7. **Threshold Status**: Pass/fail status of thresholds

### Historical Charts (Phase 2)

1. **Response Time Trends**: Line chart showing response time trends over multiple runs
2. **Throughput Trends**: Line chart for request rate and total requests
3. **Error Rate Trends**: Error rate and checks pass rate over time

### Comparison Charts (Phase 2)

1. **Current vs Baseline**: Side-by-side comparison of key metrics
2. **Multi-run Comparison**: Compare multiple test runs

## Development

### Build

```bash
# Install dependencies
npm install

# Build the package
npm run build

# Watch mode (auto-rebuild on changes)
npm run dev
```

### Testing

```bash
# Run unit tests
npm test

# Run with example k6 data
node examples/basic-usage.js
```

### Project Structure

```
k6-reporter/
├── src/
│   ├── index.js                      # Main API
│   ├── core/
│   │   ├── data-processor.js         # k6 data transformation
│   │   ├── metrics-calculator.js     # Statistical calculations
│   │   └── template-renderer.js      # HTML rendering
│   ├── visualization/
│   │   ├── chart-factory.js          # Chart.js config generator
│   │   └── chart-configs/            # Chart configuration modules
│   ├── templates/
│   │   ├── default/
│   │   │   └── index.html            # Default theme template
│   │   └── dark/
│   │       └── index.html            # Dark theme template
│   ├── storage/                       # Phase 2: History management
│   ├── exporters/                     # Phase 3: PDF/JSON/CSV
│   └── ci/                            # Phase 3: CI/CD integration
├── examples/
│   └── basic-usage.js
├── test/
├── dist/                              # Build output
└── package.json
```

## Examples

See the [examples](./examples) directory for complete usage examples:

- `basic-usage.js` - Simple report generation
- `with-history.js` - Historical tracking (Phase 2)
- `ci-integration.js` - CI/CD integration (Phase 3)

## API Reference

### `htmlReport(k6Data, options)`

Main function to generate HTML report.

**Parameters:**
- `k6Data` (Object): Raw data from k6's `handleSummary()` callback
- `options` (Object): Configuration options (optional)

**Returns:** (string) HTML report as string

**Example:**
```javascript
const report = htmlReport(data, {
  title: 'My Test Report',
  theme: 'dark'
});
```

### `setBaseline(runId, baselineName, options)` (Phase 2)

Set a specific test run as the baseline for future comparisons.

### `compareReports(runIds, options)` (Phase 2)

Generate a comparison report for multiple test runs.

### `getVersion()`

Get the package version.

## Contributing

Contributions are welcome! Please see [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines.

## License

MIT

## Credits

Inspired by [benc-uk/k6-reporter](https://github.com/benc-uk/k6-reporter) with significant enhancements and additional features.

## Support

For issues and questions, please file an issue on GitHub.

---

**Generated with k6-html-reporter** 🚀
