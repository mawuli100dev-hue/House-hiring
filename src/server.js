// server.js

import express from 'express';
import http from 'http';
import path from 'path';
import cors from 'cors';
import bodyParser from 'body-parser';
import cookieParser from 'cookie-parser';
import fs from 'fs';
import helmet from 'helmet';
import compression from 'compression';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

dotenv.config();

import { ROOT_URL } from './endpoint.js';
import cspMiddleware from './middlewares/http/csp.js';
import { logger } from './logger/logRotation.js';

// Create Express application and HTTP server
const app = express();
const server = http.createServer(app);

// Import and configure WebSocket server
import configureWebSocket from './websocketServer.js';
configureWebSocket(server);

// Configure EJS template engine
app.set('view engine', 'ejs');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Define paths for views
const viewsPath = {
  owner: path.join(__dirname, '../frontend/views/owner'),
  tenant: path.join(__dirname, '../frontend/views/tenant'),
  admin: path.join(__dirname, '../frontend/views/admin'),
};

// use CSP middleware
app.use(cspMiddleware);

// Configure middlewares
app.use(
  cors({
    origin: `${ROOT_URL}`,
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(bodyParser.json()); // Parse JSON request bodies
app.use(bodyParser.urlencoded({ extended: true })); // Parse URL-encoded request bodies
app.use(cookieParser());
app.use(helmet({ contentSecurityPolicy: false })); // Disable default CSP directives from Helmet
app.use(compression()); // Compress HTTP responses

// Create a write stream for logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.url}`);
  next();
});

// Configure static file serving with caching
// const staticOptions = { maxAge: '1d' }; // Cache static files for 1 day
app.use(express.static(path.join(__dirname, '../frontend/css'))); // staticOptions
app.use('/icon', express.static(path.join(__dirname, '../frontend/icon'))); // staticOptions
app.use('/img', express.static(path.join(__dirname, '../frontend/img'))); // staticOptions
app.use(express.static(path.join(__dirname, '../frontend/helper'))); // staticOptions

// Import routers
import frontendAdmin from './routers/frontendAdmin.js';
import frontendOwner from './routers/frontendOwner.js';
import frontendTenant from './routers/frontendTenant.js';
import backendCspReport from './routers/backendCspReport.js';
import backendAdmin from './routers/backendAdmin.js';
import backendOwner from './routers/backendOwner.js';
import backendTenant from './routers/backendTenant.js';

// Configure routes
app.use(
  '/admin',
  (req, res, next) => {
    app.set('views', viewsPath.admin);
    next();
  },
  frontendAdmin
);

app.use(
  '/owner',
  (req, res, next) => {
    app.set('views', viewsPath.owner);
    next();
  },
  frontendOwner
);

app.use(
  '/tenant',
  (req, res, next) => {
    app.set('views', viewsPath.tenant);
    next();
  },
  frontendTenant
);

// Configure backend routes
app.use('/backend-csp-report', backendCspReport);
app.use('/backend-admin', backendAdmin);
app.use('/backend-owner', backendOwner);
app.use('/backend-tenant', backendTenant);

// Route par défaut
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/views/index.html'));
});

app.get('/health', async (req, res) => {
  try {
    // Tester la connexion à la base de données
    const connection = await pool.getConnection();
    connection.release();
    res.status(200).json({ status: 'ok', database: 'connected' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Middleware to handle unhandled errors
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err.stack);
  res
    .status(500)
    .sendFile(path.join(__dirname, '../frontend/error/error-page500.html'));
});

// Middleware to handle 404 errors
app.use((req, res) => {
  logger.warn(`404 Not Found: ${req.method} ${req.url}`);
  res
    .status(404)
    .sendFile(path.join(__dirname, '../frontend/error/error-page404.html'));
});

// Start the server
const port = process.env.PORT || 3000;
server.listen(port, () => {
  logger.info(`http Server is running on port ${port}`);
});
