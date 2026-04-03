const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

let DB_PATH;
if (process.env.VERCEL) {
  // Use /tmp for serverless environment
  DB_PATH = path.join('/tmp', 'voting.db');
} else {
  DB_PATH = path.join(__dirname, 'data', 'voting.db');
}
const DB_DIR = path.dirname(DB_PATH);

// Ensure data directory exists
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

// Initialize database connection
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database');
  }
});

// Initialize schema
function initDatabase() {
  return new Promise((resolve, reject) => {
    const schemaSQL = `
      CREATE TABLE IF NOT EXISTS voters (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        cnic TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        father_name TEXT NOT NULL,
        address TEXT NOT NULL,
        photo TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS elections (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        status TEXT DEFAULT 'draft' CHECK(status IN ('draft', 'running', 'stopped')),
        is_published BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS parties (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        election_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        image TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (election_id) REFERENCES elections(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS candidates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        election_id INTEGER NOT NULL,
        party_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        image TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (election_id) REFERENCES elections(id) ON DELETE CASCADE,
        FOREIGN KEY (party_id) REFERENCES parties(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS votes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        election_id INTEGER NOT NULL,
        cnic TEXT NOT NULL,
        party_id INTEGER NOT NULL,
        candidate_id INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(election_id, cnic),
        FOREIGN KEY (election_id) REFERENCES elections(id),
        FOREIGN KEY (party_id) REFERENCES parties(id),
        FOREIGN KEY (candidate_id) REFERENCES candidates(id)
      );

      CREATE INDEX IF NOT EXISTS idx_votes_election_cnic ON votes(election_id, cnic);
      CREATE INDEX IF NOT EXISTS idx_votes_election ON votes(election_id);
    `;

    db.exec(schemaSQL, (err) => {
      if (err) {
        console.error('Error initializing database:', err.message);
        reject(err);
      } else {
        // Migration to add is_published if not exists
        db.exec('ALTER TABLE elections ADD COLUMN is_published BOOLEAN DEFAULT 0;', (alterErr) => {
          // It will error if the column exists, we can safely ignore
          console.log('Database schema initialized');
          resolve();
        });
      }
    });
  });
}

// Database query helpers
function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) {
        reject(err);
      } else {
        resolve({ id: this.lastID, changes: this.changes });
      }
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row);
      }
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
}

module.exports = {
  db,
  initDatabase,
  run,
  get,
  all
};
