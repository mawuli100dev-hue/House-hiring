# Image principale
FROM node:18

# Mise à jour et installation de MySQL client avec gestion des erreurs
RUN apt-get clean && \
    rm -rf /var/lib/apt/lists/* && \
    apt-get update && \
    apt-get install -y default-mysql-client && \
    rm -rf /var/lib/apt/lists/*

# Définir le répertoire de travail
WORKDIR /app

# Copier package.json et package-lock.json séparément
COPY package*.json ./

# Installer les dépendances
RUN npm install

# Copier le reste des fichiers
COPY . .

# Exposer le port de l'application
EXPOSE 3000

# Script de démarrage
COPY start.sh /start.sh
RUN chmod +x /start.sh

CMD ["npm", "start"]