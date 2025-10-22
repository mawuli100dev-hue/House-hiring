#!/bin/bash

MAX_RETRIES=30
RETRY_INTERVAL=2

if [ "$NODE_ENV" = "production" ]; then
    npm start
else
    echo "Attente de MySQL..."
    for i in $(seq 1 $MAX_RETRIES); do
        if mysql -h mysql -u "$DB_USER" -p"$DB_PASS" -e "SELECT 1"; then
            echo "MySQL est prêt !"
            npm start
            exit 0
        fi
        echo "Tentative $i/$MAX_RETRIES..."
        sleep $RETRY_INTERVAL
    done
    echo "Impossible de se connecter à MySQL après $MAX_RETRIES tentatives"
    exit 1
fi