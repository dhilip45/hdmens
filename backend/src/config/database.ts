import fs from 'fs';
import path from 'path';
import mysql, { Pool, PoolConnection } from 'mysql2/promise';
import { env } from './env';

let pool: Pool | null = null;

export function getPool(): Pool {
  if (!pool) {
    pool = mysql.createPool({
      host: env.db.host,
      port: env.db.port,
      user: env.db.user,
      password: env.db.password,
      database: env.db.name,
      waitForConnections: true,
      connectionLimit: 15,
      queueLimit: 0,
      decimalNumbers: true,
    });
  }
  return pool;
}

export async function withTransaction<T>(fn: (conn: PoolConnection) => Promise<T>): Promise<T> {
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function resolveDatabaseDir(): string | null {
  const candidates = [
    path.resolve(__dirname, '../../../database'),
    path.resolve(__dirname, '../../database'),
    path.resolve(process.cwd(), 'database'),
    path.resolve(process.cwd(), '../database'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir)) {
      return dir;
    }
  }
  return null;
}

export async function initDatabaseWithRetry(): Promise<void> {
  const attempts = env.db.retryAttempts;
  const delayMs = env.db.retryDelayMs;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const bootstrapConn = await mysql.createConnection({
        host: env.db.host,
        port: env.db.port,
        user: env.db.user,
        password: env.db.password,
        multipleStatements: true,
      });

      await bootstrapConn.query(
        `CREATE DATABASE IF NOT EXISTS \`${env.db.name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
      );

      const dbDir = resolveDatabaseDir();
      if (dbDir && env.autoMigrate) {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { runMigrations } = require(path.join(dbDir, 'migrations/migrate.js'));
        await runMigrations(bootstrapConn);
      }

      if (dbDir && env.autoSeed) {
        await bootstrapConn.query(`USE \`${env.db.name}\`;`);
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { seedCustomers } = require(path.join(dbDir, 'seeds/seed-customers.js'));
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { seedProducts } = require(path.join(dbDir, 'seeds/seed-products.js'));
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { seedOrders } = require(path.join(dbDir, 'seeds/seed-orders.js'));
        await seedCustomers(bootstrapConn);
        await seedProducts(bootstrapConn);
        await seedOrders(bootstrapConn);
      }

      await bootstrapConn.end();

      // Verify pool connectivity
      const testConn = await getPool().getConnection();
      await testConn.ping();
      testConn.release();

      console.log(`[db] Connected to MySQL database "${env.db.name}" on attempt ${attempt}.`);
      return;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(
        `[db] Connection attempt ${attempt}/${attempts} failed: ${message}. Retrying in ${delayMs}ms...`
      );
      if (attempt === attempts) {
        throw err;
      }
      await sleep(delayMs);
    }
  }
}
