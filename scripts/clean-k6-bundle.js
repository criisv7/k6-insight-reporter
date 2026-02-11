#!/usr/bin/env node
/**
 * Clean k6 Bundle
 *
 * Removes CommonJS module.exports statements from the k6 bundle
 * to make it compatible with k6's ES module-only environment
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function cleanBundle() {
  const bundlePath = path.join(__dirname, '../dist/k6-reporter.bundle.js');

  if (!fs.existsSync(bundlePath)) {
    console.error('❌ Bundle not found:', bundlePath);
    process.exit(1);
  }

  // Read bundle
  let content = fs.readFileSync(bundlePath, 'utf-8');

  // Comment out all module.exports blocks
  // This preserves code structure while making them inactive
  content = content.replace(/^(\s*)(module\.exports\s*=\s*\{[\s\S]*?\};)/gm, '$1/* $2 */');

  // Write cleaned bundle
  fs.writeFileSync(bundlePath, content);

  console.log('✅ Cleaned k6 bundle (removed CommonJS exports)');
}

try {
  cleanBundle();
} catch (error) {
  console.error('❌ Error cleaning bundle:', error.message);
  process.exit(1);
}
