import mysql from 'mysql2/promise';
import { logger } from '../src/logger/logRotation.js';

import dotenv from 'dotenv';

dotenv.config();

/**
 * Creates and exports a MySQL connection pool.
 *
 * The pool is configured with the database connection parameters read from
 * environment variables. It manages a pool of connections to the database
 * to improve performance and handle concurrent requests.
 *
 * @returns {mysql.Pool} - The MySQL connection pool.
 */

const createPool = () => {
  const isProduction = process.env.NODE_ENV === 'production';

  // Logging de debug
  logger.info('Database Configuration:', {
    isProduction,
    host: isProduction ? process.env.ALWAYSDATA_DB_HOST : process.env.DB_HOST,
    user: isProduction ? process.env.ALWAYSDATA_DB_USER : process.env.DB_USER,
    database: isProduction
      ? process.env.ALWAYSDATA_DB_NAME
      : process.env.DB_NAME,
    port: process.env.DB_PORT || 3306,
  });

  return mysql.createPool({
    host: isProduction ? process.env.ALWAYSDATA_DB_HOST : process.env.DB_HOST,
    user: isProduction ? process.env.ALWAYSDATA_DB_USER : process.env.DB_USER,
    password: isProduction
      ? process.env.ALWAYSDATA_DB_PASS
      : process.env.DB_PASS,
    database: isProduction
      ? process.env.ALWAYSDATA_DB_NAME
      : process.env.DB_NAME,
    port: process.env.DB_PORT || 3306,
    ssl: isProduction
      ? {
          rejectUnauthorized: true,
        }
      : false,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    connectTimeout: 10000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
  });
};

const pool = createPool();

async function testConnection() {
  try {
    const connection = await pool.getConnection();
    logger.info('Database connected successfully!');
    connection.release();
  } catch (err) {
    logger.info('Database Connection Error:', err);
    logger.error('Database Connection Error:', {
      message: err.message,
      stack: err.stack,
    });
  }
}

testConnection();

export default pool;
