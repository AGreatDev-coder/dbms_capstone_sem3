/**
 * Imports database/full_production_dump.sql into a target MySQL server (e.g. Aiven / TiDB / Railway).
 * Usage:
 *   DB_HOST=... DB_PORT=... DB_USER=... DB_PASSWORD=... DB_NAME=... DB_SSL=true node backend/scripts/import_dump_remote.js
 */

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function run() {
  const host = process.env.DB_HOST;
  const port = parseInt(process.env.DB_PORT || '3306', 10);
  const user = process.env.DB_USER;
  const password = process.env.DB_PASSWORD;
  const database = process.env.DB_NAME || 'defaultdb';
  const useSsl = process.env.DB_SSL !== 'false';

  if (!host || !user || !password) {
    console.error('Missing DB_HOST, DB_USER, or DB_PASSWORD.');
    process.exit(1);
  }

  const dumpPath = path.join(__dirname, '..', '..', 'database', 'full_production_dump.sql');
  const sql = fs.readFileSync(dumpPath, 'utf8');

  console.log(`Connecting to ${host}:${port}/${database} (SSL=${useSsl})...`);
  const conn = await mysql.createConnection({
    host,
    port,
    user,
    password,
    database,
    multipleStatements: true,
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  });

  console.log('Connected! Importing full_production_dump.sql...');
  await conn.query(sql);

  const [tables] = await conn.query('SHOW TABLES');
  const [counts] = await conn.query(
    'SELECT (SELECT COUNT(*) FROM Hospital) AS hospitals, (SELECT COUNT(*) FROM Person) AS persons, (SELECT COUNT(*) FROM AppUser) AS users, (SELECT COUNT(*) FROM BloodUnit) AS blood_units'
  );
  console.log(`Import complete! Tables created: ${tables.length}`);
  console.log('Row counts:', counts[0]);

  await conn.end();
}

run().catch((err) => {
  console.error('Import failed:', err.message);
  process.exit(1);
});
