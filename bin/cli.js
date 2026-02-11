#!/usr/bin/env node

/**
 * CLI tool for k6-insight-reporter
 * Generate HTML reports from k6 summary.json files
 */

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load CommonJS module
const { htmlReport } = require('../dist/index.cjs');

// Parse command line arguments
const args = process.argv.slice(2);

// Handle history subcommand
if (args[0] === 'history') {
  // Delegate to history CLI
  const historyArgs = args.slice(1); // Remove 'history' from args

  const child = spawn('node', [path.join(__dirname, 'cli-history.js'), ...historyArgs], {
    stdio: 'inherit'
  });

  child.on('exit', (code) => {
    process.exit(code || 0);
  });

  // Don't exit here - wait for child process to complete
}

function printHelp() {
  console.log(`
k6-insight-reporter - Generate beautiful HTML reports from k6 test results

Usage:
  k6-insight-reporter <input.json> [options]
  k6-insight-reporter history <command> [options]

Arguments:
  input.json              Path to k6 summary.json file (required)

Options:
  -o, --output <file>     Output HTML file path (default: report.html)
  -t, --title <title>     Report title (default: "k6 Performance Report")
  --theme <theme>         Theme: default, dark, minimal (default: default)
  --metrics <file>        Time-series metrics file (metrics-processed.json)
  --url-metrics <file>    URL-level metrics from k6 --out json=file.json
  --env <environment>     Environment name (e.g., production, staging)
  --commit <hash>         Git commit hash
  --branch <branch>       Git branch name
  --build <number>        Build number
  --project <name>        Project name for history grouping (default: default)
  --save-history          Save test results to history database (default: true)
  --no-save-history       Disable saving to history database
  --retention <days>      Retention period in days (default: 90)
  -h, --help              Show this help message

History Commands:
  history list            List historical test runs
  history info            Show database information
  history clear           Clear historical data
  history export          Export history to JSON

Examples:
  # Basic usage
  k6-insight-reporter summary.json

  # Custom output and title
  k6-insight-reporter summary.json -o my-report.html -t "API Load Test"

  # With metadata
  k6-insight-reporter summary.json --env production --commit abc123

  # View test history
  k6-insight-reporter history list --project my-api

  # Use with k6
  k6 run test.js --summary-export=summary.json && k6-insight-reporter summary.json
`);
}

function parseArgs(args) {
  const config = {
    input: null,
    output: 'report.html',
    title: 'k6 Performance Report',
    theme: 'default',
    metrics: null,
    urlMetrics: null,
    metadata: {},
    project: 'default',
    saveHistory: true,
    retentionDays: 90
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    const next = args[i + 1];

    switch (arg) {
      case '-h':
      case '--help':
        printHelp();
        process.exit(0);
        break;

      case '-o':
      case '--output':
        config.output = next;
        i++;
        break;

      case '-t':
      case '--title':
        config.title = next;
        i++;
        break;

      case '--theme':
        config.theme = next;
        i++;
        break;

      case '--metrics':
        config.metrics = next;
        i++;
        break;

      case '--url-metrics':
        config.urlMetrics = next;
        i++;
        break;

      case '--env':
        config.metadata.environment = next;
        i++;
        break;

      case '--commit':
        config.metadata.gitCommit = next;
        i++;
        break;

      case '--branch':
        config.metadata.gitBranch = next;
        i++;
        break;

      case '--build':
        config.metadata.buildNumber = next;
        i++;
        break;

      case '--project':
        config.project = next;
        i++;
        break;

      case '--save-history':
        config.saveHistory = true;
        break;

      case '--no-save-history':
        config.saveHistory = false;
        break;

      case '--retention':
        config.retentionDays = parseInt(next, 10);
        i++;
        break;

      default:
        if (!arg.startsWith('-') && !config.input) {
          config.input = arg;
        }
    }
  }

  return config;
}

async function main() {
  const config = parseArgs(args);

  // Validate input
  if (!config.input) {
    console.error('Error: Input file is required\n');
    printHelp();
    process.exit(1);
  }

  // Check if input file exists
  if (!fs.existsSync(config.input)) {
    console.error(`Error: Input file not found: ${config.input}`);
    process.exit(1);
  }

  try {
    // Read k6 data
    const k6Data = JSON.parse(fs.readFileSync(config.input, 'utf-8'));

    // Auto-detect and process metrics
    let timeSeriesData = null;

    if (config.metrics && fs.existsSync(config.metrics)) {
      // User provided metrics file explicitly
      console.log(`📈 Loading time-series data from ${config.metrics}...`);
      timeSeriesData = JSON.parse(fs.readFileSync(config.metrics, 'utf-8'));
    } else {
      // Try to auto-detect metrics.json in current directory
      const autoMetricsPath = path.join(process.cwd(), 'metrics.json');
      const autoProcessedPath = path.join(process.cwd(), 'metrics-processed.json');

      if (fs.existsSync(autoMetricsPath)) {
        console.log(`📈 Processing time-series data...`);

        try {
          // Process metrics automatically (silently)
          execSync(`node "${path.join(__dirname, 'process-metrics.js')}" "${autoMetricsPath}" "${path.resolve(config.input)}"`, {
            stdio: 'pipe'  // Suppress detailed output
          });

          // Load processed metrics
          if (fs.existsSync(autoProcessedPath)) {
            timeSeriesData = JSON.parse(fs.readFileSync(autoProcessedPath, 'utf-8'));
            console.log(`✅ Time-series graph included\n`);
          }
        } catch (error) {
          console.warn(`⚠️  Could not process metrics: ${error.message}`);
          console.warn(`   Continuing without time-series data...\n`);
        }
      }
    }

    // Process URL metrics and time-series if provided
    let urlMetricsData = null;
    if (config.urlMetrics) {
      if (fs.existsSync(config.urlMetrics)) {
        console.log(`🔗 Processing URL-level metrics...`);
        // Dynamic import for ES modules
        const { parseUrlMetrics } = await import('../dist/url-metrics-parser.js');
        urlMetricsData = await parseUrlMetrics(config.urlMetrics);
        console.log(`✅ Found ${urlMetricsData.summary.totalUrls} unique URLs with ${urlMetricsData.summary.totalRequests} total requests\n`);

        // Also process time-series data from the same file if not already loaded
        if (!timeSeriesData) {
          console.log(`📈 Processing time-series data...`);
          try {
            const { parseTimeSeriesMetrics } = await import('../dist/timeseries-parser.js');
            timeSeriesData = await parseTimeSeriesMetrics(config.urlMetrics);
            console.log(`✅ Time-series data processed (${timeSeriesData.duration.durationSeconds}s duration)\n`);
          } catch (error) {
            console.warn(`⚠️  Could not process time-series data: ${error.message}\n`);
          }
        }
      } else {
        console.warn(`⚠️  URL metrics file not found: ${config.urlMetrics}`);
      }
    }

    // Generate report
    const html = htmlReport(k6Data, {
      title: config.title,
      theme: config.theme,
      metadata: config.metadata,
      timeSeriesData: timeSeriesData,
      urlMetrics: urlMetricsData,
      project: config.project,
      saveHistory: config.saveHistory,
      retentionDays: config.retentionDays,
      environment: config.metadata.environment
    });

    // Write output
    fs.writeFileSync(config.output, html);

    // Clean up temporary files AFTER report is generated
    const cleanupMetricsPath = path.join(process.cwd(), 'metrics.json');
    const cleanupProcessedPath = path.join(process.cwd(), 'metrics-processed.json');
    try {
      if (fs.existsSync(cleanupMetricsPath)) fs.unlinkSync(cleanupMetricsPath);
      if (fs.existsSync(cleanupProcessedPath)) fs.unlinkSync(cleanupProcessedPath);
    } catch (cleanupError) {
      // Silently ignore cleanup errors
    }

    const outputPath = path.resolve(config.output);
    const size = (fs.statSync(config.output).size / 1024).toFixed(2);

    console.log(`✅ Report generated successfully!\n`);
    console.log(`   Title:  ${config.title}`);
    if (config.metadata.environment) {
      console.log(`   Env:    ${config.metadata.environment}`);
    }
    console.log(`\n💡 Open the file in your browser to view the report.`);
    console.log(`   file://${outputPath}\n`);

  } catch (error) {
    console.error('Error generating report:', error.message);
    if (error.stack) {
      console.error(error.stack);
    }
    process.exit(1);
  }
}

// Only run main if not handling history command
if (args[0] !== 'history') {
  main().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}
