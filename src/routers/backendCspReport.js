import express from 'express';
const router = express.Router();
import fs from 'fs';
import path from 'path';
import { logger } from '../logger/logRotation.js';
import bodyParser from 'body-parser';

/**
 * Route for report csp violation.
 * POST /csp-violation-report
 */
router.post(
  '/csp-violation',
  bodyParser.text({ type: 'application/csp-report' }),
  (req, res) => {
    logger.info('Headers:', req.headers);
    logger.info('Method:', req.method);

    // Parse manuellement le corps de la requête en JSON
    let report = {};
    try {
      report = JSON.parse(req.body)['csp-report'] || JSON.parse(req.body);
    } catch (e) {
      logger.error('Error parsing CSP report:', e);
    }

    logger.info('Request received at /csp-violation:', req.body);
    logger.info('CSP Violation Report:', report);

    fs.appendFile(
      path.join(__dirname, '../report/csp-reports.log'),
      `${new Date().toISOString()} -- ${JSON.stringify(report)}\n`,
      (err) => {
        if (err) {
          logger.error('Error recording CSP report:', err);
        }
      }
    );

    res.status(204).end(); // Respond with no content
  }
);

export default router;
