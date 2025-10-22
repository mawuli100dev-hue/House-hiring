import axios from 'axios';
import fs from 'fs';
import FormData from 'form-data';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { logger } from '../logger/logRotation.js';

dotenv.config();

const {
  CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET,
  CLOUDINARY_UPLOAD_PRESET,
} = process.env;

/**
 * Upload unsigned d'une image vers Cloudinary
 * @param {string} imagePath - chemin local vers le fichier image
 * @returns {Promise<string>} - URL sécurisée de l'image uploadée
 */
export const handleUpload = async (imagePath) => {
  try {
    if (!fs.existsSync(imagePath)) {
      throw new Error("Le fichier n'existe pas");
    }

    const stats = fs.statSync(imagePath);

    const formData = new FormData();
    formData.append('file', fs.createReadStream(imagePath));
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

    // ⚠️ URL d'upload : ne pas mettre de transformation ici !
    const uploadUrl = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`;

    const response = await axios.post(uploadUrl, formData, {
      headers: {
        ...formData.getHeaders(),
      },
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
      timeout: 30000,
    });

    logger.info('✅ Upload réussi');
    logger.info('🔗 URL originale:', response.data.secure_url);

    // Exemple : ajouter la transformation dans l'URL pour limiter hauteur à 70 px
    // Remplacer "/upload/" par "/upload/h_70,c_limit/" dans l'URL pour l'affichage
    const transformedUrl = response.data.secure_url.replace(
      '/upload/',
      '/upload/h_70,c_limit/'
    );

    // Tu peux retourner l'URL transformée si tu veux directement afficher la version redimensionnée
    return transformedUrl;
  } catch (error) {
    logger.error('❌ Erreur upload:', error.message);
    if (error.response) {
      logger.error('📄 Réponse Cloudinary:', error.response.data);
    }
    throw error;
  }
};

/**
 * Supprime une image Cloudinary (signature obligatoire)
 * @param {string} imageUrl - URL complète de l'image
 * @returns {Promise<Object>}
 */
export const handleDelete = async (imageUrl) => {
  if (!imageUrl) {
    logger.warn('⚠️ handleDelete appelé sans URL');
    return null;
  }

  try {
    // Retirer la transformation de l'URL si elle existe
    const originalUrl = imageUrl.replace('/upload/h_70,c_limit/', '/upload/');

    // Extraire public_id (garde les sous-dossiers)
    // Exemple URL Cloudinary:
    // https://res.cloudinary.com/<cloud_name>/image/upload/v1234567890/folder1/folder2/nom_image.jpg
    const urlObj = new URL(originalUrl);
    const parts = urlObj.pathname.split('/'); // ['', 'image', 'upload', 'v1234567890', 'folder1', ..., 'image.jpg']
    const uploadIndex = parts.indexOf('upload');
    if (uploadIndex === -1) {
      throw new Error('URL invalide pour Cloudinary');
    }
    // public_id = tout ce qui suit 'upload/vXXXXXX/' sans extension
    const publicIdParts = parts.slice(uploadIndex + 2);
    let publicId = publicIdParts.join('/');
    publicId = publicId.replace(/\.[^/.]+$/, ''); // supprime extension

    const timestamp = Math.floor(Date.now() / 1000);

    // Signature Cloudinary : sha1("public_id=...&timestamp=...<API_SECRET>")
    const toSign = `public_id=${publicId}&timestamp=${timestamp}${CLOUDINARY_API_SECRET}`;
    const signature = crypto.createHash('sha1').update(toSign).digest('hex');

    const form = new FormData();
    form.append('public_id', publicId);
    form.append('api_key', CLOUDINARY_API_KEY);
    form.append('timestamp', timestamp);
    form.append('signature', signature);

    const response = await axios.post(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/destroy`,
      form,
      { headers: form.getHeaders() }
    );

    logger.info('✅ Image supprimée avec succès');
    return response.data;
  } catch (error) {
    logger.error('❌ Erreur suppression:', error.message);
    if (error.response) {
      logger.error('📄 Réponse Cloudinary:', error.response.data);
    }
    throw error;
  }
};

/**
 * Met à jour une image Cloudinary : upload nouveau fichier + suppression ancien
 * @param {string} newImagePath - chemin local du nouveau fichier
 * @param {string} oldImageUrl - URL de l'ancienne image à supprimer
 * @returns {Promise<string>} - URL transformée de la nouvelle image
 */
export const handleUpdate = async (newImagePath, oldImageUrl) => {
  try {
    const newImageUrl = await handleUpload(newImagePath);
    if (oldImageUrl) {
      await handleDelete(oldImageUrl);
    }
    logger.info('✅ Mise à jour terminée');
    return newImageUrl;
  } catch (error) {
    logger.error('❌ Erreur mise à jour:', error.message);
    throw error;
  }
};
