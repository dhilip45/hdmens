const fs = require('fs');
const path = require('path');

function loadEnv() {
  const dotenvPath = path.resolve(__dirname, '../../backend/node_modules/dotenv');
  if (fs.existsSync(dotenvPath)) {
    require(dotenvPath).config({ path: path.resolve(__dirname, '../../.env') });
  }
}

function getMysql2() {
  const localPath = path.resolve(__dirname, '../../backend/node_modules/mysql2/promise');
  if (fs.existsSync(localPath)) {
    return require(localPath);
  }
  return require('mysql2/promise');
}

async function runMigrations(existingConnection = null) {
  loadEnv();
  const mysql = getMysql2();

  const dbConfig = {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  };
  const dbName = process.env.DB_NAME || 'hd_mens_collections';

  const connection =
    existingConnection ||
    (await mysql.createConnection({
      ...dbConfig,
    }));

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    await connection.query(`USE \`${dbName}\`;`);

    const migrationsDir = __dirname;
    const files = fs
      .readdirSync(migrationsDir)
      .filter((file) => file.endsWith('.sql'))
      .sort();

    await connection.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        filename VARCHAR(255) NOT NULL,
        applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_schema_migrations_filename (filename)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    const [appliedRows] = await connection.query('SELECT filename FROM schema_migrations');
    const appliedSet = new Set(appliedRows.map((r) => r.filename));

    for (const file of files) {
      if (appliedSet.has(file)) {
        continue;
      }
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      await connection.query(sql);
      await connection.query('INSERT INTO schema_migrations (filename) VALUES (?)', [file]);
      console.log(`[migrate] Applied migration: ${file}`);
    }
  } finally {
    if (!existingConnection) {
      await connection.end();
    }
  }
}

if (require.main === module) {
  runMigrations()
    .then(() => {
      console.log('[migrate] All migrations complete.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[migrate] Migration failed:', err);
      process.exit(1);
    });
}

module.exports = { runMigrations };
