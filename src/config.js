// 📂 src/config.js
// Centralização de configurações e variáveis de ambiente

require('dotenv').config();

const CONFIG = {
    // 👑 CONFIGURAÇÕES DO DONO
    NUMERO_DONO: (process.env.NUMERO_DONO || "").trim(),
    
    // ⚙️ CONFIGURAÇÕES TÉCNICAS
    PLAYERS_DB_PATH: "./src/dados/players.json",
    RATE_LIMIT_WINDOW: 1000 * 5, 
    RATE_LIMIT_MAX_REQUESTS: 3,
    CLIMA_CHANGE_INTERVAL: 1000 * 60 * 30, // 30 minutos
};

module.exports = CONFIG;

