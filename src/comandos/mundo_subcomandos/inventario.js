// 📂 src/comandos/mundo_subcomandos/inventario.js
const fs = require("fs-extra");

const { POCOES, RECEITAS, LOOT_ITEMS } = require("../../dados/constantes");

async function inventario(sock, from, message, db, user) {
    let p = db[user];
    if (!p) return false;

    let mats = p.materiais || {};
    
    let categorias = {
        '⚔️ EQUIPAMENTOS': [],
        '📦 CAIXAS': [],
        '🗝️ CHAVES': [],
        '🧪 POÇÕES': [],
        '🌲 FLORESTA': [],
        '🦇 CAVERNA': [],
        '🌋 VULCÃO': [],
        '🌑 ABISMO': [],
        '🐉 IMPOSSÍVEL': [],
        '🎣 COLETA & PESCA': [],
        '❓ OUTROS': []
    };

    // Mapeamento de itens por área
    const mapaAreas = {
        'gosma': '🌲 FLORESTA', 'pele': '🌲 FLORESTA', 'adaga_quebrada': '🌲 FLORESTA', 'coroa_goblin': '🌲 FLORESTA', 'madeira': '🌲 FLORESTA', 'maca': '🌲 FLORESTA',
        'asa_morcego': '🦇 CAVERNA', 'osso': '🦇 CAVERNA', 'couro_troll': '🦇 CAVERNA', 'massueira': '🦇 CAVERNA', 'pedra': '🦇 CAVERNA', 'ferro': '🦇 CAVERNA', 'ouro': '🦇 CAVERNA', 'diamante': '🦇 CAVERNA', 'areia': '🦇 CAVERNA',
        'brasa': '🌋 VULCÃO', 'pedra_magica': '🌋 VULCÃO', 'escama': '🌋 VULCÃO', 'pena_eterna': '🌋 VULCÃO',
        'chifre': '🌑 ABISMO', 'essencia_sombra': '🌑 ABISMO', 'coroa_maldita': '🌑 ABISMO', 'onipotencia': '🌑 ABISMO',
        'escama_divina': '🐉 IMPOSSÍVEL',
        'peixe': '🎣 COLETA & PESCA', 'peixe_raro': '🎣 COLETA & PESCA', 'madeira_nobre': '🎣 COLETA & PESCA', 'erva_vida': '🎣 COLETA & PESCA', 'erva_mana': '🎣 COLETA & PESCA'
    };

    for (let [k, v] of Object.entries(mats)) {
        // Formata o nome pra ficar bonitinho
        let nomeLimpo = k.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
        let str = `▪️ ${v}x ${nomeLimpo} (${k})`;

        let isEquip = false;
        let equipData = null;

        if (RECEITAS && RECEITAS[k] && RECEITAS[k].atk !== undefined) {
            isEquip = true;
            equipData = RECEITAS[k];
        } else if (LOOT_ITEMS && LOOT_ITEMS[k] && LOOT_ITEMS[k].atk !== undefined) {
            isEquip = true;
            equipData = LOOT_ITEMS[k];
        }

        if (isEquip) {
            let stats = [];
            if (equipData.atk) stats.push(`ATK:${equipData.atk}`);
            if (equipData.def) stats.push(`DEF:${equipData.def}`);
            categorias['⚔️ EQUIPAMENTOS'].push(`▪️ ${v}x ${equipData.nome} [${stats.join(' ')}] (${k})`);
        } else if (k.startsWith('caixa_') || k.startsWith('bau_')) {
            categorias['📦 CAIXAS'].push(str);
        } else if (k.startsWith('chave_')) {
            categorias['🗝️ CHAVES'].push(str);
        } else if (POCOES && POCOES[k]) {
            categorias['🧪 POÇÕES'].push(str);
        } else if (mapaAreas[k]) {
            categorias[mapaAreas[k]].push(str);
        } else {
            categorias['❓ OUTROS'].push(str);
        }
    }

    let listaStr = "";
    for (let [cat, itens] of Object.entries(categorias)) {
        if (itens.length > 0) {
            itens.sort((a, b) => a.localeCompare(b));
            listaStr += `\n*${cat}*\n${itens.join("\n")}\n`;
        }
    }

    if (!listaStr) listaStr = "_Mochila vazia_";

    let equipTxt = p.equip ? `${p.equip.nome} (ATK:${p.equip.atk} DEF:${p.equip.def})` : "Mãos Nuas";
    await sock.sendMessage(from, { text: `🎒 *MOCHILA DE ${p.nome.toUpperCase()}*\n\n⚔️ Equip: ${equipTxt}\n${listaStr}\n💰 ${p.moedas} Ouro` });

    return true;
}

module.exports = { inventario };
