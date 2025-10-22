// Load environment variables
import dotenv from 'dotenv';

dotenv.config();

// Define configuration based on environment variables
const IP = process.env.IP || 'localhost';
const PORT = process.env.PORT || 3000;
const isDevelopment = process.env.NODE_ENV === 'development';

// Construct the root URL based on environment
const protocol = isDevelopment ? 'http' : 'https';
const wsProtocol = isDevelopment ? 'ws' : 'wss';

// Construct the root URL
const ROOT_URL = isDevelopment
  ? `${protocol}://${IP}:${PORT}`
  : 'https://house-hiring-web-site.onrender.com';

const SOCKET_URL = isDevelopment
  ? `${wsProtocol}://${IP}:${PORT}`
  : 'wss://house-hiring-web-site.onrender.com';

// Define specific paths
const PATHS = {
  OWNER: 'owner',
  RESET_PWD: 'reset-pwd',
  REDIRECT: 'redirect',
};

// Construct specific URLs
const ownerRootURL = `${ROOT_URL}/${PATHS.OWNER}`;
const ownerResetPwdURL = `${ROOT_URL}/${PATHS.OWNER}/${PATHS.RESET_PWD}`;
const ownerRedirectURL = `${ROOT_URL}/${PATHS.OWNER}/${PATHS.REDIRECT}`;

// ownerResetPwdURL =
// Export URLs
export {
  IP,
  PORT,
  isDevelopment,
  ROOT_URL,
  SOCKET_URL,
  ownerResetPwdURL,
  ownerRedirectURL,
};
