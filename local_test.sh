# Nettoyer tout
docker-compose down -v
rm -rf mysql_data

# Recréer et démarrer
mkdir mysql_data
docker-compose up --build -d

# Vérifier les logs
docker-compose logs -f

# Tester l'endpoint de santé
curl http://localhost:3000/health