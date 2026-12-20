// 📂 src/comandos/mundo_subcomandos/quests.js
const fs = require("fs-extra");
const { QUESTS_DATA } = require("../../dados/constantes");

async function quests(sock, from, message, db, user, args, playersPath) {
    let p = db[user];
    if (!p) return false;

    // 1. ACEITAR UMA QUEST
    let acao = args[0]?.toLowerCase();
    // Atalho rápido: .quests 1 -> .quests aceitar historia_1
    if (!isNaN(acao) && acao.trim() !== '') {
        args[1] = acao;
        acao = 'aceitar';
    }

    if (acao === 'aceitar' || acao === 'pegar') {
        let questId = args[1]?.toLowerCase();
        
        // Atalho: .quests aceitar 1 -> .quests aceitar historia_1
        if (questId && !isNaN(questId)) {
            questId = `historia_${questId}`;
        }

        if (!questId) return sock.sendMessage(from, { text: "⚠️ Diga qual missão! Ex: *.quests aceitar historia_1* ou apenas *.quests 1*" });

        let quest = QUESTS_DATA[questId];
        if (!quest) return sock.sendMessage(from, { text: "❌ Missão não encontrada." });

        if (p.missao) return sock.sendMessage(from, { text: `⚠️ Você já tem uma missão ativa!\n🎯 *${p.missao.nome || p.missao.alvo}*\nProgresso: ${p.missao.qtdOriginal - p.missao.qtd}/${p.missao.qtdOriginal}\n\n👉 *.quests abandonar* para desistir.` });

        // Verifica nível (para quests de história)
        if (quest.req && p.nivel < quest.req) {
            return sock.sendMessage(from, { text: `🔒 Nível insuficiente! Requer Nvl ${quest.req}.` });
        }

        // Aceita a quest
        p.missao = {
            id: questId,
            nome: quest.nome,
            alvo: quest.alvo,
            qtd: quest.qtd,
            qtdOriginal: quest.qtd,
            premio: quest.premio,
            xp: quest.xp,
            isGuilda: false
        };

        fs.writeJsonSync(playersPath, db);
        return sock.sendMessage(from, { text: `📜 *MISSÃO ACEITA!*\n\n🎯 *${quest.nome}*\n📝 ${quest.desc}\n💰 Prêmio: ${quest.premio}g | ✨ ${quest.xp} XP\n\n_Boa sorte, aventureiro!_` });
    }

    // 2. ABANDONAR QUEST
    if (acao === 'abandonar' || acao === 'desistir') {
        if (!p.missao) return sock.sendMessage(from, { text: "❌ Você não tem missão ativa." });

        let nomeMissao = p.missao.nome || p.missao.alvo;
        p.missao = null;
        fs.writeJsonSync(playersPath, db);
        return sock.sendMessage(from, { text: `🗑️ Missão *${nomeMissao}* abandonada.` });
    }

    // 3. VER PROGRESSO DA MISSÃO ATIVA
    if (acao === 'status' || acao === 'progresso') {
        if (!p.missao) return sock.sendMessage(from, { text: "❌ Você não tem missão ativa.\n👉 Use *.quests* para ver as disponíveis." });

        let m = p.missao;
        let progresso = (m.qtdOriginal || m.qtd) - m.qtd;
        let total = m.qtdOriginal || m.qtd;

        return sock.sendMessage(from, { text: `📋 *MISSÃO ATIVA*\n\n🎯 *${m.nome || m.alvo}*\n📊 Progresso: ${progresso}/${total}\n💰 Prêmio: ${m.premio}g | ✨ ${m.xp} XP\n\n👉 *.quests abandonar* para desistir.` });
    }

    // 4. LISTAR QUESTS DISPONÍVEIS (Padrão)
    let texto = `📜 *QUADRO DE MISSÕES*\n_Escolha seu destino, aventureiro._\n\n`;

    // Missão ativa?
    if (p.missao) {
        let m = p.missao;
        let progresso = (m.qtdOriginal || m.qtd) - m.qtd;
        let total = m.qtdOriginal || m.qtd;
        texto += `🔴 *MISSÃO ATIVA:* ${m.nome || m.alvo}\n   📊 ${progresso}/${total} | 💰 ${m.premio}g\n   👉 *.quests status* | *.quests abandonar*\n\n━━━━━━━━━━━━━━━━━━━━\n\n`;
    }

    // Diárias
    let temDiaria = false;
    for (let id in QUESTS_DATA) {
        let q = QUESTS_DATA[id];
        if (q.tipo === 'diaria') {
            if (!temDiaria) { texto += `📅 *MISSÕES DIÁRIAS*\n\n`; temDiaria = true; }
            texto += `🔹 *${q.nome}*\n   📝 ${q.desc}\n   💰 ${q.premio}g | ✨ ${q.xp} XP\n   👉 *.quests aceitar ${id}*\n\n`;
        }
    }

    // História
    let temHistoria = false;
    for (let id in QUESTS_DATA) {
        let q = QUESTS_DATA[id];
        if (q.tipo === 'historia') {
            if (!temHistoria) { texto += `📖 *MISSÕES DE HISTÓRIA*\n\n`; temHistoria = true; }
            let bloqueado = q.req && p.nivel < q.req ? `🔒 Nvl ${q.req}` : `✅ Disponível`;
            texto += `🔸 *${q.nome}*\n   📝 ${q.desc}\n   💰 ${q.premio}g | ✨ ${q.xp} XP | ${bloqueado}\n   👉 *.quests aceitar ${id}*\n\n`;
        }
    }

    // Caçadas
    let temCacada = false;
    for (let id in QUESTS_DATA) {
        let q = QUESTS_DATA[id];
        if (q.tipo === 'cacada') {
            if (!temCacada) { texto += `🏹 *MURAL DE CAÇADAS (Opcionais)*\n\n`; temCacada = true; }
            let bloqueado = q.req && p.nivel < q.req ? `🔒 Nvl ${q.req}` : `✅ Disponível`;
            texto += `🎯 *${q.nome}*\n   📝 ${q.desc}\n   💰 ${q.premio}g | ✨ ${q.xp} XP | ${bloqueado}\n   👉 *.quests aceitar ${id}*\n\n`;
        }
    }

    texto += `_Dica: Use *.quests status* para ver progresso._`;

    return sock.sendMessage(from, { text: texto });
}

module.exports = { quests };
