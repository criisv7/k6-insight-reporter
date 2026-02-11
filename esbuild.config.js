import esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isWatch = process.argv.includes('--watch');

// Build options for Node.js CLI
const buildOptions = {
  entryPoints: ['src/index.js'],
  bundle: true,
  platform: 'node',
  target: 'node16',
  external: [
    'chart.js',
    'chartjs-plugin-zoom',
    'handlebars',
    'puppeteer',
    'puppeteer-core',
    'better-sqlite3'
  ],
  sourcemap: true,
  minify: false,
  logLevel: 'info'
};

// Build CommonJS version (for Node.js CLI)
const cjsBuild = {
  ...buildOptions,
  outfile: 'dist/index.cjs',
  format: 'cjs'
};

// Build ES Module version (for Node.js)
const esmBuild = {
  ...buildOptions,
  outfile: 'dist/index.esm.js',
  format: 'esm'
};

// Build k6-compatible bundle (for k6 handleSummary)
const k6BundleBuild = {
  entryPoints: ['src/bundle/entry.js'],
  bundle: true,
  platform: 'browser',  // Browser-compatible, works in k6's Goja
  target: 'es2020',     // Modern ES, supported by Goja
  format: 'esm',        // ES modules
  outfile: 'dist/k6-reporter.bundle.js',
  external: [],         // Bundle everything (no external dependencies)
  sourcemap: false,     // Disable sourcemaps to avoid confusing k6
  minify: false,
  logLevel: 'error',    // Reduce noise
  mainFields: ['module', 'main'],  // Prefer ES modules
  conditions: ['module', 'import'],
  banner: {
    js: '/* k6-reporter v1.0.0 - k6-compatible bundle */'
  }
};

// Build URL metrics parser (for CLI)
const urlMetricsParserBuild = {
  entryPoints: ['src/core/url-metrics-parser.js'],
  bundle: true,
  platform: 'node',
  target: 'node16',
  format: 'esm',
  outfile: 'dist/url-metrics-parser.js',
  external: [],
  sourcemap: false,
  minify: false,
  logLevel: 'error'
};

// Build time-series parser (for CLI)
const timeseriesParserBuild = {
  entryPoints: ['src/core/timeseries-parser.js'],
  bundle: true,
  platform: 'node',
  target: 'node16',
  format: 'esm',
  outfile: 'dist/timeseries-parser.js',
  external: [],
  sourcemap: false,
  minify: false,
  logLevel: 'error'
};

async function build() {
  try {
    // Ensure dist directory exists
    if (!fs.existsSync('dist')) {
      fs.mkdirSync('dist', { recursive: true });
    }

    // Copy template files to dist (for CLI)
    copyTemplates();

    // Inline HTML template for k6 bundle
    console.log('📄 Inlining HTML template for k6 bundle...');
    execSync('node scripts/build-template.js', { stdio: 'inherit' });
    console.log('');

    console.log('Building k6-reporter...\n');

    if (isWatch) {
      // Watch mode - rebuild on file changes
      const cjsContext = await esbuild.context(cjsBuild);
      const esmContext = await esbuild.context(esmBuild);
      const k6Context = await esbuild.context(k6BundleBuild);
      const urlMetricsContext = await esbuild.context(urlMetricsParserBuild);
      const timeseriesContext = await esbuild.context(timeseriesParserBuild);

      await cjsContext.watch();
      await esmContext.watch();
      await k6Context.watch();
      await urlMetricsContext.watch();
      await timeseriesContext.watch();

      console.log('Watching for changes...');
    } else {
      // One-time build
      await Promise.all([
        esbuild.build(cjsBuild),
        esbuild.build(esmBuild),
        esbuild.build(k6BundleBuild),
        esbuild.build(urlMetricsParserBuild),
        esbuild.build(timeseriesParserBuild)
      ]);

      // Clean k6 bundle (remove CommonJS exports for k6 compatibility)
      console.log('🧹 Cleaning k6 bundle...');
      execSync('node scripts/clean-k6-bundle.js', { stdio: 'inherit' });

      console.log('\n✓ Build completed successfully!');
      console.log('  - CommonJS: dist/index.cjs');
      console.log('  - ES Module: dist/index.esm.js');
      console.log('  - k6 Bundle: dist/k6-reporter.bundle.js');
      console.log('  - URL Metrics Parser: dist/url-metrics-parser.js');
      console.log('  - Time-series Parser: dist/timeseries-parser.js');

      // Show bundle size
      const bundleSize = fs.statSync('dist/k6-reporter.bundle.js').size;
      console.log(`\n  k6 Bundle size: ${(bundleSize / 1024).toFixed(1)} KB`);
    }

  } catch (error) {
    console.error('Build failed:', error);
    process.exit(1);
  }
}

/**
 * Copy template files to dist directory
 */
function copyTemplates() {
  const templatesDir = path.join(__dirname, 'src', 'templates');
  const distTemplatesDir = path.join(__dirname, 'dist', 'templates');

  // Create dist/templates directory
  if (!fs.existsSync(distTemplatesDir)) {
    fs.mkdirSync(distTemplatesDir, { recursive: true });
  }

  // Copy all template directories
  const themeDirs = fs.readdirSync(templatesDir, { withFileTypes: true })
    .filter(dirent => dirent.isDirectory())
    .map(dirent => dirent.name);

  themeDirs.forEach(theme => {
    const sourceDir = path.join(templatesDir, theme);
    const targetDir = path.join(distTemplatesDir, theme);

    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    // Copy all files in theme directory
    const files = fs.readdirSync(sourceDir);
    files.forEach(file => {
      const sourcePath = path.join(sourceDir, file);
      const targetPath = path.join(targetDir, file);

      if (fs.statSync(sourcePath).isFile()) {
        fs.copyFileSync(sourcePath, targetPath);
        console.log(`  Copied: templates/${theme}/${file}`);
      }
    });
  });
}

// Run build
build();
