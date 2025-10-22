// ecosystem.config.js
const dotenv = require('dotenv');
dotenv.config();

logger.info('[PM2 CONFIG] NODE_ENV:', process.env.NODE_ENV);
logger.info('[PM2 CONFIG] PORT:', process.env.PORT);

const DEFAULT_PORT = 3000;

module.exports = {
  apps: [
    // {
    //   name: 'house-hiring-web-site-http-redirect',
    //   script: 'src/redirectServer.js', //'src/server.js',
    //   instances: 1,
    //   exec_mode: 'cluster', // Activer le mode de clustering
    //   env_production: {
    //     NODE_ENV: 'production',
    //     PORT: process.env.PORT,
    //   },
    //   env_development: {
    //     NODE_ENV: 'development',
    //     PORT: process.env.PORT,
    //   },
    // },
    {
      name: 'house-hiring-web-site-http-server',
      script: 'src/server.js', //'src/server.js',
      instances: 1,
      exec_mode: 'cluster', // Activer le mode de clustering
      env_production: {
        NODE_ENV: 'production',
        PORT: process.env.PORT || DEFAULT_PORT,
      },
      env_development: {
        NODE_ENV: 'development',
        PORT: process.env.PORT || DEFAULT_PORT,
      },
    },
  ],
};
