#!/bin/bash
GREEN='\033[0;32m'
NC='\033[0m'

echo -e "${GREEN}🚀 INICIANDO MONARCAS RPG V5.1...${NC}"

while true; do
    if command -v nodemon > /dev/null; then
        nodemon index.js
    else
        node index.js
    fi
    echo -e "${GREEN}♻️  Reiniciando em 5 segundos... (CTRL+C para parar)${NC}"
    sleep 5
done
