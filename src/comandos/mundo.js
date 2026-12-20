// 📂 src/comandos/mundo.js
const fs = require("fs-extra");

// 👇 IMPORTAÇÃO DE TODAS AS CONSTANTES
const {
    LOCAIS, MOBS, ITENS, CLIMAS,
    LOOT_ITEMS, DUNGEON_DATA, QUESTS_DATA, RECEITAS
} = require("../dados/constantes");

// 👇 Importa engine para Duelo, status e AGORA AS FUNÇÕES VISUAIS
const {
    calcularStatus,
    engineBatalha,
    renderizarBatalha,
    renderizarDungeon
} = require("../engine/sistemas");

// Importa subcomandos modularizados
const { duelo } = require("./mundo_subcomandos/duelar");
const { inventario } = require("./mundo_subcomandos/inventario");
const { viajar } = require("./mundo_subcomandos/viajar");
const { torre } = require("./mundo_subcomandos/torre");
const { clima } = require("./mundo_subcomandos/clima");
const { raid } = require("./mundo_subcomandos/raid");
const { abrirCaixa } = require("./mundo_subcomandos/abrir");
const { dungeon } = require('./mundo_subcomandos/dungeon');
const { pvp } = require('./mundo_subcomandos/pvp');
const { quests } = require('./mundo_subcomandos/quests');

async function comandosMundo(sock, from, message, db, user, command, args, climaGlobal, playersPath) {
    let p = db[user];
    if (!p) return false;

    switch (command) {
        case "dungeon":
        case "masmorra":
            return await dungeon(sock, from, message, db, user, args, playersPath);
        case "pvp":
        case "duelo":
            return await pvp(sock, from, message, db, user, args, climaGlobal, playersPath);
        case "duelar":
            return await duelo(sock, from, message, db, user, args, climaGlobal, playersPath);
        case "inv":
        case "mochila":
            return await inventario(sock, from, message, db, user);
        case "viajar":
            return await viajar(sock, from, message, db, user, args, playersPath);
        case "torre":
            return await torre(sock, from, message, db, user, playersPath);
        case "clima":
        case "tempo":
            return await clima(sock, from, climaGlobal);
        case "raid":
        case "boss":
            return await raid(sock, from, message, db, user, args, playersPath, climaGlobal);
        case "abrir":
            return await abrirCaixa(sock, from, message, db, user, args, playersPath);
        case "quests":
        case "quest":
        case "missoes":
        case "missao":
            return await quests(sock, from, message, db, user, args, playersPath);
        default:
            return false;
    }
}

module.exports = { comandosMundo };
