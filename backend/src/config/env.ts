import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'hd_user',
    password: process.env.DB_PASSWORD || 'hd_secure_password_2026',
    name: process.env.DB_NAME || 'hd_mens_collections',
    retryAttempts: Number(process.env.DB_RETRY_ATTEMPTS || 20),
    retryDelayMs: Number(process.env.DB_RETRY_DELAY_MS || 3000),
  },
  autoMigrate: process.env.AUTO_MIGRATE !== 'false',
  autoSeed: process.env.AUTO_SEED !== 'false',
  jwt: {
    secret: process.env.JWT_SECRET || 'hd-mens-collections-dev-jwt-secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    adminSecret: process.env.ADMIN_JWT_SECRET || 'hd-mens-collections-dev-admin-secret',
    adminExpiresIn: process.env.ADMIN_JWT_EXPIRES_IN || '1d',
  },
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:3000,http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
};
