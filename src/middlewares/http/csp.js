import crypto from 'crypto';
import { ROOT_URL, SOCKET_URL } from '../../endpoint.js';
import { logger } from '../../logger/logRotation.js';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Middleware to generate a nonce and set Content Security Policy (CSP) headers.
 *
 * @param {Object} req - The request object.
 * @param {Object} res - The response object.
 * @param {Function} next - The next middleware function in the stack.
 *
 * @description This middleware generates a random nonce (number used once) for each request and sets it in the `res.locals` object.
 * The nonce is then used in the Content Security Policy (CSP) headers to allow inline scripts and styles with the nonce attribute.
 * The CSP policy is stricter in production, allowing only specific sources and enforcing a strict policy, while in development,
 * it allows unsafe inline scripts and styles for easier debugging.
 *
 * The CSP header helps to prevent cross-site scripting (XSS) attacks by restricting the sources of scripts, styles, images, and other resources.
 */
export default (req, res, next) => {
  res.locals.nonce = crypto.randomBytes(16).toString('base64');
  const isDevelopment = process.env.NODE_ENV === 'development';

  // Définir les sources autorisées en fonction de l'environnement
  const connectSources = isDevelopment
    ? `'self' http://localhost:* ws://localhost:* http://${
        process.env.IP || 'localhost'
      }:${process.env.PORT || 3000} https://api.emailjs.com`
    : `'self' ${ROOT_URL} ${SOCKET_URL} https://house-hiring-web-site.onrender.com https://api.emailjs.com`;

  const cspPolicy = `
    default-src 'self'; 
    script-src 'self' 'nonce-${res.locals.nonce}' ${
    isDevelopment ? "'unsafe-inline' 'unsafe-eval'" : ''
  } https://unpkg.com https://cdnjs.cloudflare.com; 
    style-src 'self' 'unsafe-inline' 'nonce-${
      res.locals.nonce
    }' https://fonts.googleapis.com https://unpkg.com https://cdnjs.cloudflare.com; 
    font-src 'self' https://fonts.gstatic.com https://unpkg.com; 
    img-src 'self' data: blob: https://res.cloudinary.com; 
    connect-src ${connectSources};
    report-uri /backend-csp-report/csp-violation;
  `
    .replace(/\s+/g, ' ')
    .trim();

  try {
    res.setHeader('Content-Security-Policy', cspPolicy);
    if (isDevelopment) {
      logger.info('CSP Policy:', cspPolicy);
    }
  } catch (error) {
    logger.error('Error setting CSP header:', error);
  }

  next();
};
