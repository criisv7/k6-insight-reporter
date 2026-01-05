#!/usr/bin/env node

/**
 * CLI tool for k6-html-reporter
 * Generate HTML reports from k6 summary.json files
 */

const { htmlReport } = require('../dist/index.js');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Parse command line arguments
const args = process.argv.slice(2);

function printHelp() {
  console.log(`
k6-html-reporter - Generate beautiful HTML reports from k6 test results

Usage:
  k6-html-reporter <input.json> [options]

Arguments:
  input.json              Path to k6 summary.json file (required)

Options:
  -o, --output <file>     Output HTML file path (default: report.html)
  -t, --title <title>     Report title (default: "k6 Performance Report")
  --theme <theme>         Theme: default, dark, minimal (default: default)
  --metrics <file>        Time-series metrics file (metrics-processed.json)
  --env <environment>     Environment name (e.g., production, staging)
  --commit <hash>         Git commit hash
  --branch <branch>       Git branch name
  --build <number>        Build number
  -h, --help              Show this help message

Examples:
  # Basic usage
  k6-html-reporter summary.json

  # Custom output and title
  k6-html-reporter summary.json -o my-report.html -t "API Load Test"

  # With metadata
  k6-html-reporter summary.json --env production --commit abc123

  # Use with k6
  k6 run test.js --summary-export=summary.json && k6-html-reporter summary.json
`);
}

function parseArgs(args) {
  const config = {
    input: null,
    output: 'report.html',
    title: 'k6 Performance Report',
    theme: 'default',
    metrics: null,
    metadata: {}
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

      default:
        if (!arg.startsWith('-') && !config.input) {
          config.input = arg;
        }
    }
  }

  return config;
}

function main() {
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
    console.log(`\n📊 Generating k6 HTML report...\n`);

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

    // Generate report
    const html = htmlReport(k6Data, {
      title: config.title,
      theme: config.theme,
      metadata: config.metadata,
      timeSeriesData: timeSeriesData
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
    console.log(`   Input:  ${path.resolve(config.input)}`);
    console.log(`   Output: ${outputPath} (${size} KB)`);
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

main();
