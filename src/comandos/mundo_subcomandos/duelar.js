// 📂 src/comandos/mundo_subcomandos/duelar.js
const fs = require("fs-extra");
const { calcularStatus, engineBatalha } = require("../../engine/sistemas");

async function duelo(sock, from, message, db, user, args, climaGlobal, playersPath) {
    let p = db[user];
    if (!p) return false; // O comando principal já deve ter verificado isso, mas é bom ter aqui.

    let oponente = message.message.extendedTextMessage?.contextInfo?.participant;
    if (!oponente || !db[oponente]) {
        return sock.sendMessage(from, { text: "❌ Marque um usuário válido para duelar." });
    }
    
    let p1 = db[user];
    let p2 = db[oponente];

    if (p1 === p2) {
        return sock.sendMessage(from, { text: "❌ Você não pode lutar contra si mesmo." });
    }

    // Lógica de batalha
    let res = engineBatalha(p1, p2, p1.nome, p2.nome, climaGlobal);
    await sock.sendMessage(from, { text: res.log + `\n🏆 VENCEDOR: ${res.vencedor === 'A' ? p1.nome : p2.nome}` });
    
    // Salvar o estado do DB após a batalha (se engineBatalha não fizer isso)
    fs.writeJsonSync(playersPath, db);

    return true;
}

module.exports = { duelo };
