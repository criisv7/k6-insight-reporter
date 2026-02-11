# k6-insight-reporter

> 🚧 **BETA RELEASE** - This package is currently in beta. Features and APIs may change. Please report any issues you encounter!

[![npm version](https://img.shields.io/badge/version-1.0.0--beta-orange)](https://www.npmjs.com/package/k6-insight-reporter)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D16.0.0-brightgreen)](package.json)

**Comprehensive HTML reporter for k6 load testing** with interactive visualizations, historical tracking, and CI/CD integration.

Transform your k6 test results into beautiful, actionable insights with interactive charts, performance grading, and historical trend analysis.

---

## ⚠️ Beta Release Notice

This is a **beta release** (v1.0.0-beta). While the package is functional and tested, some features are still being refined:

- ✅ **Stable**: HTML report generation, interactive charts, historical tracking
- ⚠️ **Beta**: CI/CD integrations, advanced filtering, comparison features
- 🚧 **Planned**: PDF export, webhook notifications, regression detection

**We welcome feedback!** Please report issues, suggestions, and feature requests.

---

## 📋 Table of Contents

- [Features](#-features)
- [Installation](#-installation)
- [Quick Start](#-quick-start)
- [CLI Commands Reference](#-cli-commands-reference)
- [Configuration Options](#-configuration-options)
- [Historical Tracking](#-historical-tracking)
- [Examples](#-examples)
- [API Reference](#-api-reference)
- [Troubleshooting](#-troubleshooting)
- [Development](#-development)
- [License](#-license)

---

## ✨ Features

### Core Features (Stable)

#### 📊 **Interactive Visualizations**
- **Chart.js-powered interactive charts** with zoom, pan, and hover details
- **Time-series charts** showing metrics over test duration
- **Distribution histograms** for response time analysis
- **Gauge charts** for performance grading (A-F scale)
- **Comparison charts** for baseline vs current runs
- **Responsive design** - works on desktop, tablet, and mobile

#### 📈 **Comprehensive Metrics**
- **HTTP metrics**: Request counts, rates, data transfer
- **Response times**: avg, min, max, p50, p90, p95, p99
- **Error tracking**: Error rates, failed requests, status codes
- **Checks & thresholds**: Pass/fail rates with detailed breakdowns
- **Test groups**: Hierarchical group display with individual metrics
- **Custom metrics**: Support for k6 Counter, Rate, Gauge, Trend metrics

#### 🗄️ **Historical Tracking** (SQLite-based)
- **Automatic persistence** of test results across runs
- **Project grouping** for multi-project environments
- **Environment filtering** (dev, staging, production)
- **Performance grading** with A-F scoring system
- **Git integration** - auto-detects commit, branch, tags
- **CI/CD detection** - auto-detects GitHub Actions, GitLab CI, Jenkins
- **Retention policies** - automatic cleanup of old data

#### 🎨 **Professional Themes**
- **Default theme**: Clean, modern design with vibrant colors
- **Dark theme**: Eye-friendly dark mode
- **Customizable**: Extend with your own themes

---

## 🔧 Installation

### Global Installation (Recommended)

```bash
npm install -g k6-insight-reporter
```

**Provides CLI commands:**
- `k6-insight-reporter` - Generate reports
- `k6-with-trends` - Run k6 with automatic time-series charts

### Local Installation (Project-specific)

```bash
npm install --save-dev k6-insight-reporter
```

### Requirements

- **Node.js**: >= 16.0.0
- **k6**: Latest version ([install k6](https://k6.io/docs/getting-started/installation/))
- **OS**: macOS, Linux, Windows

---

## 📖 CLI Commands Reference

### Main Commands

#### `k6-insight-reporter` - Generate Reports

```bash
k6-insight-reporter <input.json> [options]
```

**Arguments:**
- `<input.json>` - Path to k6 summary.json file (required)

**Report Options:**
```bash
-o, --output <file>      Output HTML file path (default: report.html)
-t, --title <title>      Report title (default: "k6 Performance Report")
--theme <theme>          Theme: default, dark (default: default)
--metrics <file>         Time-series metrics file (for trend charts)
```

**Metadata Options:**
```bash
--env <environment>      Environment name (e.g., production, staging)
--commit <hash>          Git commit hash
--branch <branch>        Git branch name
--build <number>         Build number
```

**History Options:**
```bash
--project <name>         Project name for grouping (default: "default")
--save-history           Save to database (default: true)
--no-save-history        Disable saving to history
--retention <days>       Retention period in days (default: 90)
```

**Examples:**

```bash
# Basic report
k6-insight-reporter summary.json

# With project and environment
k6-insight-reporter summary.json --project "my-api" --env production

# With git metadata
k6-insight-reporter summary.json \
  --project "my-api" \
  --env production \
  --commit "abc123" \
  --branch "main" \
  --build "42"

# Custom output location
k6-insight-reporter summary.json -o reports/load-test-$(date +%Y%m%d).html

# Dark theme
k6-insight-reporter summary.json --theme dark

# With time-series metrics
k6-insight-reporter summary.json --metrics metrics-processed.json

# Disable history saving
k6-insight-reporter summary.json --no-save-history

# Custom retention (keep 30 days)
k6-insight-reporter summary.json --retention 30
```

---

### History Commands

#### `k6-insight-reporter history list` - View Historical Runs

```bash
k6-insight-reporter history list [options]
```

**Options:**
```bash
-p, --project <name>     Filter by project name
-e, --environment <env>  Filter by environment
-n, --limit <number>     Number of results (default: 20)
```

**Examples:**

```bash
# List all runs
k6-insight-reporter history list

# List for specific project
k6-insight-reporter history list --project "my-api"

# Filter by environment
k6-insight-reporter history list --project "my-api" --environment production

# Limit results
k6-insight-reporter history list --project "my-api" --limit 10

# All projects, all environments
k6-insight-reporter history list --project "*"
```

**Sample Output:**
```
┌──────────┬────────────────────┬────────────┬────────┬────────┬──────────┬────────────┬──────────┐
│ ID       │ Date               │ Env        │ Grade  │ Score  │ Requests │ p95 (ms)   │ Errors   │
├──────────┼────────────────────┼────────────┼────────┼────────┼──────────┼────────────┼──────────┤
│ a58e68da │ 2/11/2026, 4:47 PM │ production │ A      │ 95     │ 1,250    │ 145.63     │ 0.0%     │
│ 967a35f8 │ 2/11/2026, 2:30 PM │ staging    │ B      │ 85     │ 1,100    │ 245.12     │ 0.5%     │
│ 7f3d2a1c │ 2/10/2026, 10:15AM │ production │ C      │ 72     │ 890      │ 510.45     │ 1.2%     │
└──────────┴────────────────────┴────────────┴────────┴────────┴──────────┴────────────┴──────────┘

Total: 3 test run(s)
```

---

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

---

## 🙏 Credits

- Inspired by [benc-uk/k6-reporter](https://github.com/benc-uk/k6-reporter)
- Built with [Chart.js](https://www.chartjs.org/)
- Powered by [k6](https://k6.io/) by Grafana Labs

---

## 📣 Feedback & Contributions

This is a **beta release**. We highly value your feedback!

- 🐛 **Found a bug?** Open an issue
- 💡 **Have a suggestion?** Start a discussion
- 🤝 **Want to contribute?** PRs welcome!

---

**Made with ❤️ for the k6 community**

⭐ Star this project if you find it useful!

---

**Version**: 1.0.0-beta
**Last Updated**: 2026-02-11
**Status**: Beta - Stable for testing and feedback
