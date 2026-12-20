// 📂 src/comandos/mundo_subcomandos/viajar.js
const fs = require("fs-extra");
const { LOCAIS } = require("../../dados/constantes");

async function viajar(sock, from, message, db, user, args, playersPath) {
    let p = db[user];
    if (!p) return false;

    if (!args[0]) {
        let t = `🗺️ *MAPA DO MUNDO*\n\n📍 *Local Atual:* ${(p.local || 'floresta').toUpperCase()}\n\n`;
        for (let k in LOCAIS) {
            let local = LOCAIS[k];
            let reqNivel = local.nivel || 1;  // campo correto: 'nivel'
            let podeIr = p.nivel >= reqNivel;
            let icone = podeIr ? '✅' : '🔒';
            t += `${icone} *${local.nome}* — Nvl ${reqNivel}+\n`;
            if (podeIr) t += `   👉 .viajar ${k}\n`;
            t += `\n`;
        }
        return sock.sendMessage(from, { text: t });
    }

    let dest = args[0].toLowerCase();
    if (!LOCAIS[dest]) {
        return sock.sendMessage(from, { text: "❌ Local desconhecido. Use *.viajar* para ver o mapa." });
    }

    let reqNivel = LOCAIS[dest].nivel || 1;  // campo correto: 'nivel'
    if (p.nivel < reqNivel) {
        return sock.sendMessage(from, { text: `🔒 *Área bloqueada!*\n\n${LOCAIS[dest].nome} requer *Nvl ${reqNivel}*.\nSeu nível: ${p.nivel}\n\n_Continue explorando para evoluir!_` });
    }

    p.local = dest;
    fs.writeJsonSync(playersPath, db);
    return sock.sendMessage(from, { text: `🚶 *Viajou para ${LOCAIS[dest].nome}!*\nUse *.explorar* para encontrar monstros.` });
}

module.exports = { viajar };
