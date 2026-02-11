#!/usr/bin/env node

import { Command } from 'commander';
import Table from 'cli-table3';
import inquirer from 'inquirer';
import { DatabaseManager } from '../src/history/database.js';
import { TestRunRepository } from '../src/history/repository.js';

const program = new Command();

program
  .name('k6-reporter history')
  .description('Manage test history and trends')
  .version('v1.0.0-beta');

/**
 * List command - Show historical test runs
 */
program
  .command('list')
  .description('List historical test runs')
  .option('-p, --project <name>', 'Project name (use "*" for all projects)', 'default')
  .option('-e, --environment <env>', 'Filter by environment')
  .option('-n, --limit <number>', 'Number of results', '20')
  .option('--all', 'Show all projects')
  .action(async (options) => {
    try {
      const db = new DatabaseManager();
      db.connect();
      const repo = new TestRunRepository(db.db);

      // If --all flag is used, override project
      const projectFilter = options.all ? '*' : options.project;

      const runs = repo.getTestRuns(projectFilter, {
        environment: options.environment,
        limit: parseInt(options.limit)
      });

      if (runs.length === 0) {
        if (projectFilter === '*') {
          console.log('\nNo test runs found in database.');
        } else {
          console.log(`\nNo test runs found for project "${projectFilter}"`);
          if (options.environment) {
            console.log(`  Environment: ${options.environment}`);
          }
        }
        console.log('\nTip: Run a test with --save-history to start tracking.\n');
        db.close();
        process.exit(0);
      }

      const table = new Table({
        head: projectFilter === '*'
          ? ['ID', 'Project', 'Date', 'Env', 'Grade', 'Score', 'Requests', 'p95 (ms)', 'Errors']
          : ['ID', 'Date', 'Env', 'Grade', 'Score', 'Requests', 'p95 (ms)', 'Errors'],
        colWidths: projectFilter === '*'
          ? [10, 15, 20, 12, 8, 8, 10, 12, 10]
          : [10, 20, 12, 8, 8, 10, 12, 10],
        style: {
          head: ['cyan', 'bold']
        }
      });

      runs.forEach(run => {
        const row = [
          run.id.substring(0, 8),
          ...(projectFilter === '*' ? [run.project_name || '-'] : []),
          new Date(run.started_at).toLocaleString(),
          run.environment || '-',
          run.performance_grade || '-',
          run.overall_score ? run.overall_score.toFixed(0) : '-',
          run.total_requests || '-',
          run.p95_response_time ? run.p95_response_time.toFixed(2) : '-',
          run.error_rate ? `${run.error_rate.toFixed(1)}%` : '0%'
        ];
        table.push(row);
      });

      console.log('\n' + table.toString());
      console.log(`\nTotal: ${runs.length} test run(s)\n`);

      db.close();
      process.exit(0);
    } catch (error) {
      console.error('Error listing test runs:', error.message);
      process.exit(1);
    }
  });

/**
 * Info command - Show database statistics
 */
program
  .command('info')
  .description('Show database information and statistics')
  .action(() => {
    try {
      const db = new DatabaseManager();
      db.connect();
      const info = db.getInfo();
      const repo = new TestRunRepository(db.db);
      const projects = repo.getProjects();

      console.log('\n📊 Database Information:\n');
      console.log('  Path:', info.path);
      console.log('  Size:', info.sizeMB, 'MB');
      console.log('  Total Test Runs:', info.testRuns);
      console.log('  Total Projects:', info.projects);

      if (projects.length > 0) {
        console.log('\n📦 Projects:\n');
        const projectTable = new Table({
          head: ['Project', 'Runs', 'Last Run'],
          colWidths: [30, 10, 25],
          style: {
            head: ['cyan', 'bold']
          }
        });

        projects.forEach(project => {
          projectTable.push([
            project.project_name,
            project.run_count,
            new Date(project.last_run_at).toLocaleString()
          ]);
        });

        console.log(projectTable.toString());
      }

      console.log('');
      db.close();
      process.exit(0);
    } catch (error) {
      console.error('Error getting database info:', error.message);
      process.exit(1);
    }
  });

/**
 * Clear command - Delete historical data
 */
program
  .command('clear')
  .description('Clear historical test data')
  .option('-p, --project <name>', 'Project to clear (use "*" for all projects)')
  .option('-e, --environment <env>', 'Environment to clear')
  .option('--older-than <days>', 'Clear data older than N days')
  .option('--all', 'Clear ALL data from ALL projects (dangerous!)')
  .option('--confirm', 'Skip confirmation prompt')
  .action(async (options) => {
    try {
      const db = new DatabaseManager();
      db.connect();
      const repo = new TestRunRepository(db.db);

      // Determine what to clear
      const clearAll = options.all || options.project === '*';

      // Build criteria
      const criteria = {};
      if (options.project && options.project !== '*') {
        criteria.project = options.project;
      }
      if (options.environment) criteria.environment = options.environment;
      if (options.olderThan) {
        criteria.beforeDate = Date.now() - (parseInt(options.olderThan) * 24 * 60 * 60 * 1000);
      }

      // Get runs that will be deleted
      let runs;
      if (clearAll) {
        runs = repo.getTestRuns('*', { limit: 100000 });
      } else {
        runs = repo.getTestRuns(criteria.project || 'default', { limit: 100000 });
        // Filter by environment if specified
        if (options.environment) {
          runs = runs.filter(r => r.environment === options.environment);
        }
        // Filter by date if specified
        if (criteria.beforeDate) {
          runs = runs.filter(r => r.started_at < criteria.beforeDate);
        }
      }

      if (runs.length === 0) {
        console.log('\nNo test runs found matching criteria.\n');
        db.close();
        process.exit(0);
      }

      // Show what will be deleted
      console.log(`\n⚠️  About to delete ${runs.length} test run(s):`);
      if (clearAll) {
        console.log(`  🔥 CLEARING ALL PROJECTS AND ALL DATA!`);
      } else {
        if (options.project) console.log(`  Project: ${options.project}`);
        if (options.environment) console.log(`  Environment: ${options.environment}`);
        if (options.olderThan) console.log(`  Older than: ${options.olderThan} days`);
      }
      console.log('');

      // Confirm deletion
      if (!options.confirm) {
        const answer = await inquirer.prompt([{
          type: 'confirm',
          name: 'confirm',
          message: clearAll
            ? '🔥 Are you ABSOLUTELY SURE you want to delete ALL data from ALL projects?'
            : 'Are you sure you want to delete this data?',
          default: false
        }]);

        if (!answer.confirm) {
          console.log('\n❌ Cancelled\n');
          db.close();
          process.exit(0);
        }
      }

      // Delete based on criteria
      let deletedCount = 0;
      if (clearAll) {
        // Delete everything
        const result = db.db.prepare('DELETE FROM test_runs').run();
        deletedCount = result.changes;
        db.db.prepare('DELETE FROM metrics').run();
      } else {
        // Delete specific runs
        const runIds = runs.map(r => r.id);
        runIds.forEach(id => {
          db.db.prepare('DELETE FROM test_runs WHERE id = ?').run(id);
          db.db.prepare('DELETE FROM metrics WHERE test_run_id = ?').run(id);
        });
        deletedCount = runIds.length;
      }

      console.log(`\n✅ Deleted ${deletedCount} test run(s)`);

      // Vacuum database to reclaim space
      db.db.exec('VACUUM');
      console.log('✅ Database optimized\n');

      db.close();
      process.exit(0);
    } catch (error) {
      console.error('Error clearing test runs:', error.message);
      process.exit(1);
    }
  });

/**
 * Export command - Export history to JSON
 */
program
  .command('export')
  .description('Export test history to JSON file')
  .option('-p, --project <name>', 'Project name', 'default')
  .option('-o, --output <file>', 'Output file', 'history-export.json')
  .option('-n, --limit <number>', 'Number of runs to export', '100')
  .action(async (options) => {
    try {
      const db = new DatabaseManager();
      db.connect();
      const repo = new TestRunRepository(db.db);

      const runs = repo.getTestRuns(options.project, {
        limit: parseInt(options.limit)
      });

      const fs = await import('fs');
      fs.writeFileSync(options.output, JSON.stringify(runs, null, 2));

      console.log(`\n✅ Exported ${runs.length} test run(s) to ${options.output}\n`);

      db.close();
      process.exit(0);
    } catch (error) {
      console.error('Error exporting test runs:', error.message);
      process.exit(1);
    }
  });

/**
 * Details command - Show detailed metrics for a test run
 */
program
  .command('details <run-id>')
  .description('Show detailed metrics for a specific test run')
  .action(async (runId) => {
    try {
      const db = new DatabaseManager();
      db.connect();

      // Get test run with full metrics
      const run = db.db.prepare(`
        SELECT
          r.*,
          m.*
        FROM test_runs r
        LEFT JOIN metrics m ON r.id = m.test_run_id
        WHERE r.id LIKE ?
      `).get(`${runId}%`);

      if (!run) {
        console.log(`\n❌ Test run not found: ${runId}\n`);
        db.close();
        process.exit(0);
      }

      console.log('\n📊 Test Run Details\n');
      console.log('═'.repeat(60));
      console.log(`ID:           ${run.id}`);
      console.log(`Project:      ${run.project_name}`);
      console.log(`Test:         ${run.test_name}`);
      console.log(`Environment:  ${run.environment}`);
      console.log(`Date:         ${new Date(run.started_at).toLocaleString()}`);
      console.log(`Duration:     ${run.duration_seconds}s`);
      console.log(`Grade:        ${run.performance_grade} (Score: ${run.overall_score})`);
      console.log(`VUs Max:      ${run.vus_max || 'N/A'}`);

      if (run.git_commit) {
        console.log(`\nGit:`);
        console.log(`  Commit:     ${run.git_commit.substring(0, 7)}`);
        console.log(`  Branch:     ${run.git_branch || 'N/A'}`);
      }

      if (run.build_number) {
        console.log(`  Build:      ${run.build_number}`);
      }

      console.log('\n📈 Metrics\n');
      console.log('─'.repeat(60));

      console.log('\nRequests:');
      console.log(`  Total:      ${run.total_requests || 0}`);
      console.log(`  Rate:       ${(run.request_rate || 0).toFixed(2)} req/s`);
      console.log(`  Data RX:    ${((run.data_received || 0) / 1024).toFixed(2)} KB`);
      console.log(`  Data TX:    ${((run.data_sent || 0) / 1024).toFixed(2)} KB`);

      console.log('\nResponse Times:');
      console.log(`  Average:    ${(run.avg_response_time || 0).toFixed(2)} ms`);
      console.log(`  Min:        ${(run.min_response_time || 0).toFixed(2)} ms`);
      console.log(`  Max:        ${(run.max_response_time || 0).toFixed(2)} ms`);
      console.log(`  p50:        ${(run.p50_response_time || 0).toFixed(2)} ms`);
      console.log(`  p90:        ${(run.p90_response_time || 0).toFixed(2)} ms`);
      console.log(`  p95:        ${(run.p95_response_time || 0).toFixed(2)} ms`);
      console.log(`  p99:        ${(run.p99_response_time || 0).toFixed(2)} ms`);

      console.log('\nErrors:');
      console.log(`  Rate:       ${(run.error_rate || 0).toFixed(2)}%`);
      console.log(`  Count:      ${run.error_count || 0}`);

      console.log('\nChecks:');
      console.log(`  Total:      ${run.checks_total || 0}`);
      console.log(`  Passed:     ${run.checks_passed || 0}`);
      console.log(`  Failed:     ${run.checks_failed || 0}`);
      console.log(`  Pass Rate:  ${(run.checks_pass_rate || 0).toFixed(2)}%`);

      console.log('\nThresholds:');
      console.log(`  Total:      ${run.thresholds_total || 0}`);
      console.log(`  Passed:     ${run.thresholds_passed || 0}`);
      console.log(`  Failed:     ${run.thresholds_failed || 0}`);

      console.log('\n' + '═'.repeat(60) + '\n');

      db.close();
      process.exit(0);
    } catch (error) {
      console.error('Error getting test run details:', error.message);
      process.exit(1);
    }
  });

/**
 * Compare command - Generate comparison HTML report
 */
program
  .command('compare')
  .description('Generate comparison HTML report for test runs')
  .option('-p, --project <name>', 'Project name (required)', 'default')
  .option('-e, --environment <env>', 'Filter by environment')
  .option('-n, --runs <number>', 'Number of runs to compare (max 10)', '3')
  .option('-o, --output <file>', 'Output HTML file', 'comparison-report.html')
  .action(async (options) => {
    try {
      const db = new DatabaseManager();
      db.connect();
      const repo = new TestRunRepository(db.db);

      const limit = Math.min(parseInt(options.runs), 10);
      const runs = repo.getTestRuns(options.project, {
        environment: options.environment,
        limit
      });

      if (runs.length === 0) {
        console.log(`\n❌ No test runs found for project "${options.project}"\n`);
        db.close();
        process.exit(0);
      }

      if (runs.length < 2) {
        console.log(`\n⚠️  Need at least 2 runs to compare. Found: ${runs.length}\n`);
        db.close();
        process.exit(0);
      }

      console.log(`\n📊 Generating comparison report for ${runs.length} test runs...`);

      // Fetch URL metrics for all runs
      const runIds = runs.map(r => r.id);
      const urlMetrics = repo.getUrlMetricsForRuns(runIds);

      // Generate comparison HTML using template renderer
      const comparisonRenderer = await import('../src/core/comparison-renderer.js');
      const html = comparisonRenderer.renderComparisonReport(runs, options.project, urlMetrics, {
        theme: 'default',
        output: options.output
      });

      const fs = await import('fs');
      fs.default.writeFileSync(options.output, html);

      console.log(`\n✅ Comparison report generated: ${options.output}`);
      console.log(`   Comparing ${runs.length} test run(s)`);
      console.log(`   Project: ${options.project}\n`);

      db.close();
      process.exit(0);
    } catch (error) {
      console.error('Error generating comparison report:', error.message);
      process.exit(1);
    }
  });

program.parse();
