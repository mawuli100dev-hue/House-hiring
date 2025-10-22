import {
  hashPassword,
  comparePasswords,
} from '../../functions/hashComparePwd.js';
import { User } from '../../model/user.js';
import mailTest from '../../functions/emailTest.js';
import { generateOwnerToken } from '../../functions/token.js';
import { generateOTPCode } from '../../functions/otp.js';
import fs from 'fs';
import path from 'path';
import os from 'os';
const emailOtp = {};
const resetPwdEmailOtp = {};
import { logger } from '../../logger/logRotation.js';
import { createSecureCookie } from '../../functions/cookies.js';
import {
  handleDelete,
  handleUpload,
} from '../../functions/upload-image.service.js';

/**
 * Generates an OTP (One-Time Password) and sends it to the provided email address.
 * @param {Object} req - The request object containing email and password.
 * @param {Object} res - The response object used to send the response.
 * @returns {void}
 */
export const getOtp = async (req, res) => {
  const { email, pwd } = req.body;

  if (mailTest(email)) {
    const otp = generateOTPCode(); // Ensure that generateOTPCode() generates a valid OTP
    const pwdHashed = await hashPassword(pwd);
    // sendActivationEmail(email, pwdHashed, otp);
    emailOtp[email] = otp;
    logger.info(`200 OK: ${req.method} ${req.url}`);
    res.status(200).json({
      message: 'Request successful',
      codeOTP: otp,
      pwdHashed,
    });
  } else {
    logger.warn(`404 Not Found: ${req.method} ${req.url}`);
    res.status(404).json({ message: 'Entrer un email valide' });
  }
};

/**
 * Generates a password reset OTP and sends it to the provided email address if it is associated with an existing account.
 * @param {Object} req - The request object containing email.
 * @param {Object} res - The response object used to send the response.
 * @returns {void}
 */
export const getResetPwdOtp = async (req, res) => {
  const { email } = req.body;

  if (mailTest(email)) {
    const otp = generateOTPCode(); // Ensure that generateOTPCode() generates a valid OTP
    var result;
    try {
      const [rows] = await req.connection.query('CALL owner_by_email(?)', [
        email,
      ]);
      result = rows[0];
    } catch (error) {
      logger.error('Error: ' + error);
      res.status(500).json({ message: 'Internal Server Error', error });
    } finally {
      if (req.connection) {
        req.connection.release();
      }
    }
    if (result.length > 0 && result[0].id) {
      // sendResetPasswordEmail(email, otp);
      resetPwdEmailOtp[email] = otp;
      logger.info(`200 OK: ${req.method} ${req.url}`);
      res.status(200).json({ message: 'OTP sent', codeOTP: otp });
    } else {
      logger.warn(`404 Not Found: ${req.method} ${req.url}`);
      res
        .status(404)
        .json({ message: "Votre email n'est associé à aucun compte." });
    }
  } else {
    logger.warn(`404 Not Found: ${req.method} ${req.url}`);
    res.status(404).json({ message: 'Enter a valid email' });
  }
};

export const updatePwdOwner = async (req, res) => {
  const { email, otp, pwd } = req.body;

  // Validation des entrées
  if (!email || !otp || !pwd) {
    logger.warn(`400 Bad Request: ${req.method} ${req.url}`);
    return res.status(400).json({ message: 'Tous les champs sont requis' });
  }

  try {
    // Vérification de l'OTP
    if (resetPwdEmailOtp[email] !== otp) {
      logger.warn(`400 Bad Request: ${req.method} ${req.url}`);
      return res.status(400).json({ message: 'OTP invalide' });
    }

    // Suppression de l'OTP après vérification
    delete resetPwdEmailOtp[email];

    // Hachage du mot de passe
    const pwdhashed = await hashPassword(pwd);

    // Exécution de la requête SQL
    const query = 'CALL reset_pwd_owner(?, ?)';
    const values = [email, pwdhashed];

    try {
      const [result] = await req.connection.query(query, values);
      logger.info(`200 OK: ${req.method} ${req.url}`);
      return res
        .status(200)
        .json({ message: 'Mot de passe réinitialisé avec succès' });
    } catch (error) {
      logger.error("Erreur lors de l'exécution de la requête SQL", error);
      return res.status(500).json({
        message: 'Erreur lors de la réinitialisation du mot de passe',
      });
    }
  } catch (error) {
    logger.error('Erreur lors de la réinitialisation du mot de passe', error);
    return res.status(500).json({ message: 'Erreur serveur' });
  } finally {
    // Libération de la connexion
    if (req.connection) {
      req.connection.release();
    }
  }
};

/**
 * Creates a new user owner after validating the provided OTP.
 * @param {Object} req - The request object containing email, password, and OTP.
 * @param {Object} res - The response object used to send the response.
 * @returns {void}
 */
export const createUserOwner = async (req, res) => {
  const { email, pwd, otp } = req.body;

  if (!mailTest(email)) {
    logger.warn(`404 Not Found: ${req.method} ${req.url}`);
    return res.status(404).json({ message: 'Enter a valid email' });
  }

  if (emailOtp[email] !== otp) {
    logger.warn(`404 Not Found: ${req.method} ${req.url}`);
    return res.status(404).json({ message: 'OTP invalide' });
  } else {
    delete emailOtp.email; // Corrected typo here
  }

  try {
    const [result] = await req.connection.query('CALL insert_owner(?, ?)', [
      pwd,
      email,
    ]);
    const objIDSold = result[0][0]; // Object containing ID and balance
    const user = { id: objIDSold.id, email: email };
    const token = generateOwnerToken(user, '4d');
    createSecureCookie(res, token, 'owner');
    logger.info(`200 OK: ${req.method} ${req.url}`);
    res.status(200).json({
      sold: objIDSold.sold,
      message: 'Request successful',
    });
  } catch (error) {
    logger.error('Error: ' + error);
    res.status(500).json({ message: 'Internal Server Error', error });
  } finally {
    if (req.connection) {
      req.connection.release();
    }
  }
};

/**
 * Authenticates a user owner by verifying their email and password.
 * @param {Object} req - The request object containing email and password.
 * @param {Object} res - The response object used to send the response.
 * @returns {void}
 */
export const userAuth = async (req, res) => {
  const { email, pwd } = req.body;

  if (!mailTest(email)) {
    logger.warn(`404 Not Found: ${req.method} ${req.url}`);
    return res.status(404).json({ message: 'Enter a valid email' });
  }

  try {
    const [rows] = await req.connection.query('CALL show_owner(?)', [email]);
    if (rows[0][0].length === 0) {
      logger.warn(`404 Not Found: ${req.method} ${req.url}`);
      return res.status(404).json({ message: 'No user found' });
    }

    const pwdhashed = rows[0][0].pwd;
    if (await comparePasswords(pwd, pwdhashed)) {
      const user = User.jsonToNewUser(rows[0][0]);
      const token = generateOwnerToken(user, '4d');
      createSecureCookie(res, token, 'owner');
      logger.info(`200 OK: ${req.method} ${req.url}`);
      res.status(200).json({
        user: user.toJson(),
        message: 'Request successful',
      });
    } else {
      logger.warn(`404 Not Found: ${req.method} ${req.url}`);
      res.status(404).json({ message: 'Incorrect password' });
    }
  } catch (error) {
    logger.error('Error: ' + error);
    res.status(500).json({ message: 'Internal Server Error', error });
  } finally {
    if (req.connection) {
      req.connection.release();
    }
  }
};

/**
 * Retrieves information about the currently authenticated user owner.
 * @param {Object} req - The request object containing the authenticated user information.
 * @param {Object} res - The response object used to send the response.
 * @returns {void}
 */
export const myOwner = async (req, res) => {
  try {
    const userId = req.user.userId;
    const query = 'CALL owner_by_id(?)';
    const values = [userId];
    try {
      const [rows] = await req.connection.query(query, values);
      logger.info(`200 OK: ${req.method} ${req.url}`);
      res.status(200).json(rows[0][0]);
    } catch (error) {
      logger.error('Error executing query', error);
      res.status(500).json({ message: 'Server error' });
    }
  } catch (error) {
    logger.error('Error: ' + error);
    res.status(500).json({ message: 'Server error' });
  } finally {
    if (req.connection) {
      req.connection.release();
    }
  }
};

/**
 * Updates the owner information.
 * @param {Object} req - The request object containing updated owner information.
 * @param {Object} res - The response object used to send the response.
 * @returns {void}
 */
export const updateOwner = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { lastname, firstname, email, contactmoov, contacttg } = req.body;
    const query = 'CALL update_owner(?, ?, ?, ?, ?, ?)';
    const values = [userId, lastname, firstname, email, contactmoov, contacttg];

    try {
      const [result] = await req.connection.query(query, values);
      logger.info(`200 OK: ${req.method} ${req.url}`);
      res.status(200).json({ message: 'Request successful' });
    } catch (error) {
      logger.error('Error executing query', error);
      res.status(500).json({ message: 'Server error' });
    }
  } catch (error) {
    logger.error('Error: ' + error);
    res.status(500).json({ message: 'Server error' });
  } finally {
    if (req.connection) {
      req.connection.release();
    }
  }
};

/**
 * Updates the 'sold' amount for a user.
 * @param {Object} req - The request object containing the spend amount.
 * @param {Object} res - The response object used to send the response.
 * @returns {void}
 */
export const updateSold = async (req, res) => {
  const { spend } = req.body;
  const userId = req.user.userId;

  try {
    const [rows] = await req.connection.query('CALL update_sold(?, ?)', [
      userId,
      spend,
    ]);
    logger.info(`200 OK: ${req.method} ${req.url}`);
    res.status(200).json(rows[0][0].update_sold);
  } catch (error) {
    logger.error('Error updating sold:', error);
    res.status(500).json({ message: 'Internal Server Error', error });
  } finally {
    if (req.connection) {
      req.connection.release();
    }
  }
};

/**
 * Handles image upload, updates the image URL in the database, and deletes the old image if it exists.
 * @param {Object} req - The request object containing the uploaded file.
 * @param {Object} res - The response object used to send the response.
 */
export const uploadImg = async (req, res) => {
  try {
    if (!req.file) {
      logger.warn(
        `400 Bad Request: ${req.method} ${req.url} - No file uploaded`
      );
      logger.info('❌ Aucun fichier reçu');
      return res.status(400).json({ message: 'No file uploaded' });
    }

    // Récupère l'ancienne image (s'il y en a une)
    const [rows1] = await req.connection.query('CALL get_old_img_url(?)', [
      req.user.userId,
    ]);

    const oldImgUrl = rows1?.[0]?.[0]?.img_url || null;

    // Supprime l'ancienne image du Cloudinary si elle existe
    if (oldImgUrl) {
      try {
        await handleDelete(oldImgUrl);
        logger.info('✅ Ancienne image supprimée');
      } catch (error) {
        logger.error(
          "⚠️ Erreur lors de la suppression de l'ancienne image:",
          error
        );
        // On continue même si la suppression échoue
        logger.info("⚠️ Continuation malgré l'erreur de suppression");
      }
    }

    // Upload sur Cloudinary et mise à jour en base
    try {
      // Création d'un fichier temporaire pour Cloudinary
      const tempFilePath = path.join(
        os.tmpdir(),
        `temp-${Date.now()}-${req.file.originalname}`
      );
      fs.writeFileSync(tempFilePath, req.file.buffer);
      logger.info('📂 Fichier temporaire créé:', tempFilePath);

      const imgUrl = await handleUpload(tempFilePath);
      logger.info('🔗 URL Cloudinary:', imgUrl);

      // Suppression du fichier temporaire
      try {
        fs.unlinkSync(tempFilePath);
        logger.info('🗑️ Fichier temporaire supprimé');
      } catch (unlinkError) {
        logger.error(
          '⚠️ Erreur lors de la suppression du fichier temporaire:',
          unlinkError
        );
      }

      await req.connection.query('CALL set_img_url(?, ?)', [
        req.user.userId,
        imgUrl,
      ]);
      logger.info('✅ URL mise à jour en base de données');

      logger.info(`200 OK: ${req.method} ${req.url}`);
      res.status(200).json({
        imageUrl: imgUrl,
        filename: req.file.originalname,
      });
    } catch (error) {
      logger.error("❌ Erreur lors de l'upload vers Cloudinary:", error);
      // Suppression du fichier temporaire en cas d'erreur
      try {
        if (fs.existsSync(tempFilePath)) {
          fs.unlinkSync(tempFilePath);
          logger.info('🗑️ Fichier temporaire supprimé après erreur');
        }
      } catch (unlinkError) {
        logger.error(
          '⚠️ Erreur lors de la suppression du fichier temporaire:',
          unlinkError
        );
      }
      throw error;
    }
  } catch (error) {
    logger.error('❌ Erreur:', error);
    logger.error(
      `500 Internal Server Error: ${req.method} ${req.url} - ${error.message}`
    );
    res.status(500).json({
      message: 'Error uploading file',
      error: error.message,
    });
  } finally {
    if (req.connection) {
      req.connection.release();
    }
  }
};

/**
 * Inserts a new subscription record into the database.
 * @param {Object} req - The request object containing subscription details.
 * @param {Object} res - The response object used to send the response.
 * @returns {void}
 */
export const insertSubscription = async (req, res) => {
  const { email, ref, sumpaid, method } = req.body;
  const query = 'CALL insert_subscription(?, ?, ?, ?)';
  const values = [email, ref, sumpaid, method];

  try {
    const [rows] = await req.connection.query(query, values);
    logger.info(`200 OK: ${req.method} ${req.url}`);
    res.status(200).json(rows[0][0]);
  } catch (error) {
    logger.error('Error inserting subscription:', error);
    res.status(500).json({ message: 'Internal Server Error', error });
  } finally {
    if (req.connection) {
      req.connection.release();
    }
  }
};
