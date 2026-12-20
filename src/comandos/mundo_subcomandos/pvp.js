// 📂 src/comandos/mundo_subcomandos/pvp.js
const fs = require('fs-extra');
const { calcularStatus, renderizarBatalha } = require('../../engine/sistemas');

// Convites pendentes (em memória — reseta com o bot)
const convitesPendentes = new Map(); // desafiadoId -> { desafianteId, timestamp }
const CONVITE_EXPIRACAO = 2 * 60 * 1000; // 2 minutos
const PVP_ATK_CAP = 500; // Cap de ATK no PvP (evita abuso de god mode)
const PVP_DEF_CAP = 300; // Cap de DEF no PvP

// Busca jogador por nickname (exato ou parcial)
function buscarPorNick(db, nick) {
    const nickLower = nick.toLowerCase();
    // Busca exata primeiro
    for (let id in db) {
        let p = db[id];
        if (p.nome && p.nome.toLowerCase() === nickLower) return id;
    }
    // Busca parcial
    for (let id in db) {
        let p = db[id];
        if (p.nome && p.nome.toLowerCase().includes(nickLower)) return id;
    }
    return null;
}

// Engine de batalha PvP com cap de stats
function batalharPvP(p1, p2, nome1, nome2, climaGlobal) {
    let s1 = calcularStatus(p1, climaGlobal);
    let s2 = calcularStatus(p2, climaGlobal);

    // Aplicar cap para equilibrar
    let atk1 = Math.min(s1.atkTotal, PVP_ATK_CAP);
    let atk2 = Math.min(s2.atkTotal, PVP_ATK_CAP);
    let def1 = Math.min(s1.defTotal, PVP_DEF_CAP);
    let def2 = Math.min(s2.defTotal, PVP_DEF_CAP);

    let hp1 = p1.hp;
    let hp2 = p2.hp;
    let log = '';
    let turno = 1;
    let vencedor = null;

    while (hp1 > 0 && hp2 > 0 && turno <= 15) {
        let dano1 = Math.max(1, Math.floor(atk1 * (0.8 + Math.random() * 0.4) - def2 / 2));
        let crit1 = Math.random() < (s1.crit || 0.1);
        if (crit1) dano1 = Math.floor(dano1 * 1.5);
        hp2 -= dano1;
        log += `⚔️ *${nome1}* causou *${dano1}*${crit1 ? ' 💥' : ''} em ${nome2} (❤️ ${Math.max(0, hp2)})\n`;
        if (hp2 <= 0) { vencedor = 'A'; break; }

        let dano2 = Math.max(1, Math.floor(atk2 * (0.8 + Math.random() * 0.4) - def1 / 2));
        let crit2 = Math.random() < (s2.crit || 0.1);
        if (crit2) dano2 = Math.floor(dano2 * 1.5);
        hp1 -= dano2;
        log += `⚔️ *${nome2}* causou *${dano2}*${crit2 ? ' 💥' : ''} em ${nome1} (❤️ ${Math.max(0, hp1)})\n`;
        if (hp1 <= 0) { vencedor = 'B'; break; }

        turno++;
    }

    if (!vencedor) vencedor = hp1 >= hp2 ? 'A' : 'B';
    return { log, vencedor };
}

async function pvp(sock, from, message, db, user, args, climaGlobal, playersPath) {
    const p = db[user];
    if (!p) return sock.sendMessage(from, { text: '❌ Crie sua conta com .classe primeiro.' });

    if (p.combate?.ativo) {
        return sock.sendMessage(from, { text: '⚔️ Você está em combate! Termine antes de duelar.' });
    }

    const acao = args[0]?.toLowerCase();

    // ─────────────────────────────
    // ✅ ACEITAR CONVITE
    // ─────────────────────────────
    if (acao === 'aceitar') {
        const convite = convitesPendentes.get(user);
        if (!convite) return sock.sendMessage(from, { text: '❌ Você não tem convite de duelo pendente.' });

        if (Date.now() - convite.timestamp > CONVITE_EXPIRACAO) {
            convitesPendentes.delete(user);
            return sock.sendMessage(from, { text: '⌛ O convite expirou! Peça para desafiar novamente.' });
        }

        const desafiante = db[convite.desafianteId];
        if (!desafiante) {
            convitesPendentes.delete(user);
            return sock.sendMessage(from, { text: '❌ O desafiante não tem mais conta.' });
        }
        if (desafiante.combate?.ativo) {
            convitesPendentes.delete(user);
            return sock.sendMessage(from, { text: '❌ O desafiante entrou em combate. Duelo cancelado.' });
        }

        convitesPendentes.delete(user);

        await sock.sendMessage(from, {
            text: `⚔️ *DUELO COMEÇANDO!*\n\n🔴 *${desafiante.nome}* vs 🔵 *${p.nome}*\n\n_Que vença o mais habilidoso!_`
        });

        const resultado = batalharPvP(desafiante, p, desafiante.nome, p.nome, climaGlobal);
        const nomeVenc = resultado.vencedor === 'A' ? desafiante.nome : p.nome;
        const nomePerd = resultado.vencedor === 'A' ? p.nome : desafiante.nome;
        const vencedorDados = resultado.vencedor === 'A' ? desafiante : p;
        const perdedorDados = resultado.vencedor === 'A' ? p : desafiante;

        // Prêmios: XP baseado no nível médio, ouro = 5% do bolso do perdedor
        const xpPremio = Math.max(30, Math.floor(((desafiante.nivel || 1) + (p.nivel || 1)) / 2 * 15));
        const ouroPremio = Math.max(10, Math.floor((perdedorDados.moedas || 0) * 0.05));

        vencedorDados.xp = (vencedorDados.xp || 0) + xpPremio;
        vencedorDados.moedas = (vencedorDados.moedas || 0) + ouroPremio;
        perdedorDados.moedas = Math.max(0, (perdedorDados.moedas || 0) - ouroPremio);

        fs.writeJsonSync(playersPath, db);

        let msg = `━━━━━━━━━━━━━━━━\n${resultado.log}━━━━━━━━━━━━━━━━\n\n`;
        msg += `🏆 *VENCEDOR: ${nomeVenc}!*\n`;
        msg += `💀 *${nomePerd}* foi derrotado!\n\n`;
        msg += `🎁 Prêmio: *+${ouroPremio}g* e *+${xpPremio} XP* para ${nomeVenc}`;

        // Tenta imagem de batalha
        try {
            const buffer = await renderizarBatalha(
                vencedorDados, perdedorDados.classe,
                0, 100,
                vencedorDados.local || 'floresta', climaGlobal
            );
            if (buffer) {
                await sock.sendMessage(from, { image: buffer, caption: msg });
                return true;
            }
        } catch (e) {}

        await sock.sendMessage(from, { text: msg });
        return true;
    }

    // ─────────────────────────────
    // 🚫 RECUSAR CONVITE
    // ─────────────────────────────
    if (acao === 'recusar') {
        if (!convitesPendentes.has(user)) return sock.sendMessage(from, { text: '❌ Nenhum convite pendente.' });
        const convite = convitesPendentes.get(user);
        const desafiante = db[convite.desafianteId];
        convitesPendentes.delete(user);
        await sock.sendMessage(from, {
            text: `🚫 *${p.nome}* recusou o duelo${desafiante ? ` de *${desafiante.nome}*` : ''}.`
        });
        return true;
    }

    // ─────────────────────────────
    // 📨 ENVIAR CONVITE
    // ─────────────────────────────
    // Tenta resolver o alvo por: @menção → número → nickname
    const mencao = message.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    let alvoId = mencao;

    if (!alvoId && args[0]) {
        const numArg = args[0].replace(/\D/g, '');
        if (numArg.length > 7) {
            // É um número de telefone
            alvoId = db[`${numArg}@s.whatsapp.net`] ? `${numArg}@s.whatsapp.net`
                   : db[`${numArg}@lid`]            ? `${numArg}@lid`
                   : null;
        } else {
            // Trata como nickname (pode ter espaços: .pvp Rei dos Magos)
            alvoId = buscarPorNick(db, args.join(' '));
        }
    }

    if (!alvoId) {
        return sock.sendMessage(from, {
            text: `⚔️ *SISTEMA DE DUELOS PvP*\n\n` +
                  `*Como desafiar:*\n` +
                  `👉 .pvp @alguem — menção (grupo)\n` +
                  `👉 .pvp 5511999999999 — número\n` +
                  `👉 .pvp Apollo — nickname\n\n` +
                  `*Como responder:*\n` +
                  `👉 .pvp aceitar\n` +
                  `👉 .pvp recusar\n\n` +
                  `📊 Stats são limitados para duelos justos (ATK cap: ${PVP_ATK_CAP})`
        });
    }

    if (alvoId === user) return sock.sendMessage(from, { text: '❌ Você não pode duelar consigo mesmo.' });

    const alvoDados = db[alvoId];
    if (!alvoDados) return sock.sendMessage(from, { text: '❌ Jogador não encontrado ou sem conta no RPG.' });
    if (alvoDados.combate?.ativo) return sock.sendMessage(from, { text: `❌ *${alvoDados.nome}* está em combate agora.` });

    // Verifica se já tem convite pendente para esse alvo
    if (convitesPendentes.has(alvoId)) {
        const conviteExistente = convitesPendentes.get(alvoId);
        if (Date.now() - conviteExistente.timestamp < CONVITE_EXPIRACAO) {
            return sock.sendMessage(from, { text: `⏳ *${alvoDados.nome}* já tem um convite de duelo pendente.` });
        }
    }

    convitesPendentes.set(alvoId, { desafianteId: user, timestamp: Date.now() });

    return sock.sendMessage(from, {
        text: `⚔️ *DESAFIO DE DUELO!*\n\n` +
              `🔴 *${p.nome}* desafiou *${alvoDados.nome}* para um duelo!\n\n` +
              `*${alvoDados.nome}*, responda:\n` +
              `👉 *.pvp aceitar* — Aceitar o desafio ✅\n` +
              `👉 *.pvp recusar* — Recusar 🚫\n\n` +
              `⌛ Expira em *2 minutos*.`,
        mentions: [alvoId]
    });
}

module.exports = { pvp };
