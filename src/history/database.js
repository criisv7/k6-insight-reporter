import Database from 'better-sqlite3';
import path from 'path';
import os from 'os';
import fs from 'fs';
import { SCHEMA_SQL, SCHEMA_VERSION, MIGRATIONS } from './schema.js';

/**
 * Database Manager for k6-reporter history
 * Handles SQLite connection, schema initialization, and migrations
 */
export class DatabaseManager {
  constructor(dbPath = null) {
    this.dbPath = dbPath || this.getDefaultPath();
    this.db = null;
  }

  /**
   * Get default database path based on environment
   */
  getDefaultPath() {
    // CI environment - use local path for artifacts
    if (process.env.CI) {
      const dir = path.join(process.cwd(), '.k6-reporter');
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      return path.join(dir, 'history.db');
    }

    // Local development - use home directory
    const homeDir = path.join(os.homedir(), '.k6-reporter');
    if (!fs.existsSync(homeDir)) {
      fs.mkdirSync(homeDir, { recursive: true });
    }
    return path.join(homeDir, 'history.db');
  }

  /**
   * Connect to database and initialize schema
   */
  connect() {
    // Ensure directory exists
    const dir = path.dirname(this.dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Connect to database
    this.db = new Database(this.dbPath);

    // Enable WAL mode for better concurrency
    this.db.pragma('journal_mode = WAL');

    // Enable foreign keys
    this.db.pragma('foreign_keys = ON');

    // Initialize schema
    this.initializeSchema();

    return this.db;
  }

  /**
   * Initialize database schema
   */
  initializeSchema() {
    // Check if tables exist
    const tablesExist = this.db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='test_runs'")
      .get();

    if (!tablesExist) {
      // First-time setup
      console.log('Initializing database schema...');
      this.db.exec(SCHEMA_SQL);
      console.log('✅ Database initialized');
    } else {
      // Check schema version and run migrations if needed
      this.runMigrations();
    }
  }

  /**
   * Run database migrations
   */
  runMigrations() {
    const currentVersion = this.getSchemaVersion();

    if (currentVersion < SCHEMA_VERSION) {
      console.log(`Migrating database from v${currentVersion} to v${SCHEMA_VERSION}...`);

      for (let version = currentVersion + 1; version <= SCHEMA_VERSION; version++) {
        if (MIGRATIONS[version]) {
          console.log(`  Applying migration v${version}...`);
          this.db.exec(MIGRATIONS[version]);
        }
      }

      // Update schema version
      this.db.prepare('UPDATE schema_version SET version = ?, applied_at = ?')
        .run(SCHEMA_VERSION, Date.now());

      console.log('✅ Database migrated');
    }
  }

  /**
   * Get current schema version
   */
  getSchemaVersion() {
    try {
      const result = this.db
        .prepare('SELECT version FROM schema_version ORDER BY version DESC LIMIT 1')
        .get();
      return result ? result.version : 0;
    } catch (error) {
      return 0;
    }
  }

  /**
   * Close database connection
   */
  close() {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }

  /**
   * Create database backup
   */
  backup(backupPath) {
    if (!this.db) {
      throw new Error('Database not connected');
    }

    // Ensure backup directory exists
    const dir = path.dirname(backupPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Use SQLite backup API
    return this.db.backup(backupPath);
  }

  /**
   * Get database information
   */
  getInfo() {
    if (!this.db) {
      return { connected: false };
    }

    const runCount = this.db
      .prepare('SELECT COUNT(*) as count FROM test_runs')
      .get().count;

    const projectCount = this.db
      .prepare('SELECT COUNT(DISTINCT project_name) as count FROM test_runs')
      .get().count;

    const stats = fs.statSync(this.dbPath);

    return {
      connected: true,
      path: this.dbPath,
      sizeBytes: stats.size,
      sizeMB: (stats.size / 1024 / 1024).toFixed(2),
      testRuns: runCount,
      projects: projectCount
    };
  }
}
