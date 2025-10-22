import multer from 'multer';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { logger } from '../../logger/logRotation.js';

// Utilisation du dossier temporaire du système
const uploadDir = path.join(os.tmpdir(), 'house-hiring-uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configuration de Multer
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // limite à 5MB
  },
  fileFilter: function (req, file, cb) {
    if (!file.originalname.match(/\.(jpg|jpeg|png|gif)$/)) {
      logger.error('❌ Type de fichier non autorisé');
      return cb(new Error('Seuls les fichiers images sont autorisés!'), false);
    }
    logger.info('✅ Type de fichier accepté');
    cb(null, true);
  },
}).single('file');

// Middleware d'upload
const uploadMiddleware = (req, res, next) => {
  return new Promise((resolve, reject) => {
    upload(req, res, function (err) {
      logger.info('📥 Callback Multer appelé');

      if (err instanceof multer.MulterError) {
        logger.error('🛑 Erreur Multer:', err);
        reject(
          res.status(400).json({
            message: 'Erreur Multer',
            error: err.message,
            code: err.code,
          })
        );
        return;
      } else if (err) {
        logger.error('🛑 Autre erreur:', err);
        reject(
          res.status(400).json({
            message: "Erreur lors de l'upload",
            error: err.message,
          })
        );
        return;
      }

      if (!req.file) {
        logger.error('❌ Aucun fichier reçu dans la requête');
        reject(res.status(400).json({ message: 'Aucun fichier reçu' }));
        return;
      }

      logger.info('✅ Upload réussi, passage au contrôleur');
      resolve();
    });
  })
    .then(() => {
      next();
    })
    .catch((error) => {
      logger.error("❌ Erreur dans le middleware d'upload:", error);
      next(error);
    });
};

export { uploadMiddleware, uploadDir };
