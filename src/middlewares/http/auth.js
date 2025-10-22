// middlewares/auth.js
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { logger } from '../../logger/logRotation.js';
import { readCookie } from '../../functions/cookies.js';

/**
 * Middleware to authenticate requests using JWT tokens.
 *
 * @param {Object} req - The request object, which contains the headers and other data.
 * @param {Object} res - The response object, used to send responses back to the client.
 * @param {string} type - The type of user (Admin, owner, tenant).
 * @param {Function} next - The next middleware function to be executed.
 * @throws {Object} - Responds with a 401 status if no token is provided, or a 403 status if the token is invalid.
 *
 * Factory function to create an authentication middleware for different user types.
 *
 * @param {string} type - The type of user (Admin, owner, tenant).
 * @returns {Function} - The middleware function to authenticate requests using JWT tokens.
 */
export default (type) => {
  return (req, res, next) => {
    logger.info(`🔒 Début de l'authentification pour ${type}`);
    const token = readCookie(req, `${type}Token`);
    logger.info('🔑 Token trouvé:', token ? 'Oui' : 'Non');

    if (!token) {
      logger.info('❌ Pas de token trouvé');
      logger.warn(`Authentication failed: No token provided for ${type}`);
      return res.status(401).json({ message: 'Token not provided' });
    }

    jwt.verify(token, process.env.TOKEN_KEY, (err, decoded) => {
      if (err) {
        logger.info('❌ Token invalide:', err.message);
        logger.error('Token verification failed:', err);
        return res.status(403).json({ message: 'Token not valid' });
      }

      logger.info('✅ Token valide');
      req.user = decoded;
      next();
    });
  };
};
