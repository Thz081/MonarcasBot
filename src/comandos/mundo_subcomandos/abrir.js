// 📂 src/comandos/mundo_subcomandos/abrir.js
const fs = require("fs-extra");
const { LOOT_ITEMS, CLASSES } = require("../../dados/constantes");

async function abrirCaixa(sock, from, message, db, user, args, playersPath) {
    let p = db[user];
    if (!p) return sock.sendMessage(from, { text: "❌ Crie conta." });

    const tipos = ["comum", "incomum", "rara", "raro", "epica", "lendaria", "mitica", "secreta"];
    let tipoCaixa = args[0]?.toLowerCase();

    if (tipoCaixa === "raro") tipoCaixa = "rara"; // Padroniza para a caixa que está no inventário (caixa_rara)

    if (!tipoCaixa || !tipos.includes(tipoCaixa)) {
        return sock.sendMessage(from, { text: `📦 *INVENTÁRIO DE CAIXAS*\n\nUse: .abrir [tipo]\nEx: .abrir comum | .abrir lendaria` });
    }

    let itemKey = `caixa_${tipoCaixa}`;
    if (!p.materiais || !p.materiais[itemKey] || p.materiais[itemKey] <= 0) {
        return sock.sendMessage(from, { text: `❌ Você não tem nenhuma *Caixa ${tipoCaixa.toUpperCase()}*!` });
    }

    p.materiais[itemKey]--;
    if (p.materiais[itemKey] <= 0) delete p.materiais[itemKey];

    if (!LOOT_ITEMS) return sock.sendMessage(from, { text: "⚠️ Sistema de Loot não configurado." });

    let classData = CLASSES[p.classe || 'campones'];
    let baseClass = classData ? (classData.base || p.classe) : 'campones';

    let tipoLoot = tipoCaixa === "rara" ? "raro" : tipoCaixa; // No LOOT_ITEMS o tipo está como 'raro'

    let dropsPossiveis = Object.entries(LOOT_ITEMS).filter(([key, item]) => {
        if (item.tipo !== tipoLoot) return false;
        if (item.classe && item.classe !== p.classe && item.classe !== baseClass) return false;
        return true;
    });

    if (dropsPossiveis.length === 0) {
        return sock.sendMessage(from, { text: "❌ Não há itens configurados para este tipo de caixa." });
    }

    let dropAleatorio = dropsPossiveis[Math.floor(Math.random() * dropsPossiveis.length)];
    let dropKey = dropAleatorio[0];
    let itemData = dropAleatorio[1];

    if (!p.materiais) p.materiais = {};
    
    // Adiciona o item ganho na mochila
    p.materiais[dropKey] = (p.materiais[dropKey] || 0) + 1;

    // --- NOVOS BÔNUS DA CAIXA ---
    let pontosGanhos = Math.floor(Math.random() * 5) + 3; // 3 a 7 pontos
    p.pontos = (p.pontos || 0) + pontosGanhos;

    let ouroGanho = Math.floor(Math.random() * 50000) + 10000; // 10k a 60k
    p.moedas += ouroGanho;

    let diamanteGanho = Math.floor(Math.random() * 3) + 1; // 1 a 3 diamantes
    p.materiais['diamante'] = (p.materiais['diamante'] || 0) + diamanteGanho;

    fs.writeJsonSync(playersPath, db);
    
    let adjetivoRaridade = tipoCaixa.charAt(0).toUpperCase() + tipoCaixa.slice(1);
    
    let msgFinal = `🎉 *CAIXA ${tipoCaixa.toUpperCase()} ABERTA!*\n\n`;
    msgFinal += `Você encontrou um equipamento de raridade ${adjetivoRaridade}!\n`;
    msgFinal += `⚔️ *${itemData.nome}*\n`;
    msgFinal += `📊 ATK: ${itemData.atk || 0} | DEF: ${itemData.def || 0}\n`;
    msgFinal += `_(Adicionado à mochila)_\n\n`;
    msgFinal += `🎁 *BÔNUS DA CAIXA:*\n`;
    msgFinal += `✨ +${pontosGanhos} Pontos de Atributo Livre\n`;
    msgFinal += `💰 +${ouroGanho} Moedas de Ouro\n`;
    msgFinal += `💎 +${diamanteGanho} Diamante(s)\n`;

    return sock.sendMessage(from, { text: msgFinal });
    
    return true;
}

module.exports = { abrirCaixa };
