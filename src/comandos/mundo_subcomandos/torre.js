// 📂 src/comandos/mundo_subcomandos/torre.js
const fs = require("fs-extra");
const { MOBS } = require("../../dados/constantes");

async function torre(sock, from, message, db, user, playersPath) {
    let p = db[user];
    if (!p) return false;

    if (!p.torre) p.torre = 1;
    if (p.hp < 20) return sock.sendMessage(from, { text: "❌ Vida muito baixa para entrar na Torre!" });

    let andar = p.torre;
    
    if (andar > 60) return sock.sendMessage(from, { text: "🗼 *FIM DA TORRE!* Você chegou ao topo da torre! (Aguarde o Big Update para subir mais)" });

    let mobHp = 100 + (andar * 50);
    let mobAtk = 10 + (andar * 5);
    let mobXp = 50 + (andar * 10);
    let mobGold = 20 + (andar * 10);

    let nomeMob = `Guardião do Andar ${andar}`;
    let isBossId = null;

    if (andar === 10) isBossId = 'rei_goblin';
    else if (andar === 20) isBossId = 'troll_anciao';
    else if (andar === 30) isBossId = 'fenix';
    else if (andar === 40) isBossId = 'sombra';
    else if (andar === 50) isBossId = 'rei_lich';
    else if (andar === 60) isBossId = 'deus_caido';

    if (isBossId) {
        let baseMob = MOBS[isBossId];
        
        if (isBossId === 'rei_goblin') nomeMob = 'Rei Goblin';
        else if (isBossId === 'troll_anciao') nomeMob = 'Troll Ancião';
        else if (isBossId === 'fenix') nomeMob = 'Fênix';
        else if (isBossId === 'sombra') nomeMob = 'Sombra Suprema';
        else if (isBossId === 'rei_lich') nomeMob = 'Rei Lich Imortal';
        else if (isBossId === 'deus_caido') nomeMob = 'Deus Caído Supremo';

        let multiplicadorTorre = 1 + (andar / 100); 
        mobHp = Math.floor(baseMob.hp * multiplicadorTorre);
        mobAtk = Math.floor(baseMob.atk * multiplicadorTorre);
        mobXp = Math.floor(baseMob.xp * multiplicadorTorre * 2);
        mobGold = Math.floor(baseMob.gold * multiplicadorTorre * 2);
    }

    p.combate = {
        ativo: true,
        inimigo: nomeMob,
        idOriginal: isBossId || null,
        hpInimigo: mobHp,
        maxHpInimigo: mobHp,
        atkInimigo: mobAtk,
        xp: mobXp,
        gold: mobGold,
        isTorre: true
    };
    fs.writeJsonSync(playersPath, db);
    return sock.sendMessage(from, { text: `🗼 *ENTRANDO NA TORRE...*\n\nAndar Atual: *${andar}*\nInimigo: *${nomeMob}*\nHP: ${mobHp} | ATK: ${mobAtk}\n\nPrepare-se! Use .atacar` });
}

module.exports = { torre };
