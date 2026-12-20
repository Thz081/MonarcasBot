// 📂 src/comandos/trabalho.js
const fs = require('fs-extra');
const { ITENS, POCOES, RECEITAS, CLASSES } = require('../dados/constantes');

// Configuração de Cooldowns (em milissegundos)
const COOLDOWN = {
    minerar: 30 * 1000,      // 30 segundos
    lenhar:  30 * 1000,      // 30 segundos
    pescar:  30 * 1000,      // 30 segundos
    coletar: 4 * 60 * 1000   // 4 minutos
};

// MAPA DE NOMES DE ERVAS
const NOMES_ERVAS = {
    'erva_vida': '🌿 Erva da Vida',
    'erva_mana': '🔮 Erva de Mana',
    'raiz_pedra': '🪨 Raiz de Pedra',
    'flor_fogo': '🔥 Flor de Fogo'
};

// 🧠 FUNÇÃO NOVA: VERIFICAR PROGRESSO DA QUEST
function verificarQuest(p, acao, sock, from, db) {
    if (p.missao && p.missao.alvo === acao && p.missao.qtd > 0) {
        p.missao.qtd--;
        
        // Se zerou, completou!
        if (p.missao.qtd <= 0) {
            let premioGold = p.missao.premio || 0;
            let premioXp = p.missao.xp || 0;

            if (p.buff_xp_ate) {
                if (Date.now() <= p.buff_xp_ate) premioXp *= (p.buff_xp_valor || 2);
                else delete p.buff_xp_ate;
            }

            if (p.buff_ouro_ate) {
                if (Date.now() <= p.buff_ouro_ate) premioGold *= (p.buff_ouro_valor || 2);
                else delete p.buff_ouro_ate;
            }

            if (p.guilda && db.guildas && db.guildas[p.guilda]) {
                let g = db.guildas[p.guilda];
                if (g.buff_xp) premioXp += Math.floor(premioXp * (g.buff_xp / 100));
                if (g.buff_dinheiro) premioGold += Math.floor(premioGold * (g.buff_dinheiro / 100));
            }
            
            p.moedas += premioGold;
            p.xp += premioXp;
            p.missao = null; // Limpa a missão
            
            sock.sendMessage(from, { text: `✅ *MISSÃO CUMPRIDA!* ✅\n\n💰 +${premioGold} Ouro\n✨ +${premioXp} XP` });
        } else {
            // Mostra quanto falta (Feedback visual importante)
            // sock.sendMessage(from, { text: `📉 Quest: Falta ${p.missao.qtd}...` });
        }
    }
}

async function comandosTrabalho(sock, from, message, db, user, command, args, playersPath) {
    let p = db[user];
    if (!p) return false;

    // Função Auxiliar de Cooldown
    function checkCooldown(cmd) {
        let agora = Date.now();
        let ultimo = p[`cd_${cmd}`] || 0;
        if (agora - ultimo < COOLDOWN[cmd]) {
            let falta = Math.ceil((COOLDOWN[cmd] - (agora - ultimo)) / 1000);
            return falta;
        }
        return 0;
    }

    // ⛏️ --- MINERAR ---
    if (command === 'minerar') {
        let tempo = checkCooldown('minerar');
        if (tempo > 0) return sock.sendMessage(from, { text: `⏳ Você está exausto. Espere ${tempo}s.` });

        if (!p.materiais) p.materiais = {};

        let chances = Math.random();
        let item = "", qtd = 1;

        if (chances < 0.10) { item = "diamante"; qtd = 10; } // 10% de chance
        else if (chances < 0.30) { item = "ouro"; qtd = 50; } // 20% de chance (0.30 - 0.10) - Ouro buffado!
        else if (chances < 0.70) { item = "ferro"; qtd = 10; } // 40% de chance (0.70 - 0.30)
        else if (chances < 0.85) { item = "areia"; qtd = 10; } // 15% de chance (0.85 - 0.70)
        else { item = "pedra"; qtd = 10; } // 15% de chance

        p.materiais[item] = (p.materiais[item] || 0) + qtd;
        
        let ganhoXp = 10;
        if (p.buff_xp_ate) { if (Date.now() <= p.buff_xp_ate) ganhoXp *= (p.buff_xp_valor || 2); else delete p.buff_xp_ate; }
        if (p.guilda && db.guildas && db.guildas[p.guilda] && db.guildas[p.guilda].buff_xp) {
            ganhoXp += Math.floor(ganhoXp * (db.guildas[p.guilda].buff_xp / 100));
        }
        p.xp += ganhoXp;
        p.cd_minerar = Date.now(); 

        // CHECK DE QUEST
        verificarQuest(p, 'coleta_minerio', sock, from, db);

        fs.writeJsonSync(playersPath, db);
        await sock.sendMessage(from, { text: `⛏️ Você cavou e encontrou:\n*${qtd}x ${item.toUpperCase()}* (+10 XP)` });
        return true;
    }

    // ⚒️ COMANDO FORJAR
    if (command === 'forjar') {
        if (!args[0]) {
            let lista = `⚒️ *FORJA DO FERREIRO*\n_Traga materiais, eu faço a mágica._\n\n`;
            for (let k in RECEITAS) {
                let r = RECEITAS[k];
                let reqs = Object.entries(r.req || {}).map(([m, q]) => `${q}x ${m}`).join(', ');
                let stats = [];
                if (r.atk) stats.push(`ATK:${r.atk}`);
                if (r.def) stats.push(`DEF:${r.def}`);
                let statsStr = stats.length > 0 ? ` | ${stats.join(' ')}` : '';
                lista += `🔨 *${r.nome}*${statsStr} | TIPO:${(r.tipo || 'comum').toUpperCase()}\n   📦 Req: ${reqs}\n   👉 Cmd: .forjar ${k}\n\n`;
            }
            return sock.sendMessage(from, { text: lista });
        }

        let item = args[0].toLowerCase();
        let r = RECEITAS[item];
        if (!r) return sock.sendMessage(from, { text: "❌ Receita não encontrada na forja." });

        if (r.tipo && r.tipo !== 'chave' && r.tipo !== 'material' && r.tipo !== 'defesa' && r.tipo !== 'hibrido') {
            let classData = CLASSES[p.classe || 'campones'];
            if (classData) {
                if (classData.tipo === 'fisico' && r.tipo === 'magico') {
                    return sock.sendMessage(from, { text: "❌ Sua classe (Física) não pode equipar armas mágicas!" });
                }
                if (classData.tipo === 'magico' && r.tipo === 'fisico') {
                    return sock.sendMessage(from, { text: "❌ Sua classe (Mágica) não pode equipar armas físicas!" });
                }
            }
        }

        let mats = p.materiais || {};
        for (let m in r.req) {
            if ((mats[m] || 0) < r.req[m]) return sock.sendMessage(from, { text: `❌ Falta material: ${m}` });
        }

        for (let m in r.req) {
            mats[m] -= r.req[m];
            if (mats[m] <= 0) delete mats[m];
        }

        if (r.tipo === 'chave' || r.tipo === 'material') {
            mats[item] = (mats[item] || 0) + 1;
            fs.writeJsonSync(playersPath, db);
            return sock.sendMessage(from, { text: `🔥 *FORJADO!*\nVocê criou: *${r.nome}*!` });
        } else {
            mats[item] = (mats[item] || 0) + 1;
            fs.writeJsonSync(playersPath, db);
            return sock.sendMessage(from, { text: `🔥 *FORJADO!* A lâmina brilha...\nVocê adicionou *${r.nome}* à sua mochila!\n_(Use .equipar ${item} para usar)_` });
        }
    }

    // 🪓 --- LENHAR ---
    if (command === 'lenhar') {
        let tempo = checkCooldown('lenhar');
        if (tempo > 0) return sock.sendMessage(from, { text: `⏳ Espere ${tempo}s para lenhar.` });

        if (!p.materiais) p.materiais = {};

        let chance = Math.random();
        let item = '';
        let qtd = 1;
        let msg = '';

        if (chance < 0.05) {
            item = 'folha_dourada';
            msg = '✨ *SORTE!* Uma *Folha Dourada* caiu da árvore sagrada!';
        } else if (chance < 0.20) {
            item = 'madeira_nobre';
            msg = '🪵 Você encontrou tora de *Madeira Nobre*!';
        } else if (chance < 0.40) {
            item = 'maca';
            msg = '🍎 Você balançou a árvore e caiu uma *Maçã*!';
        } else {
            item = 'madeira';
            qtd = Math.floor(Math.random() * 3) + 1;
            msg = `🪓 Você cortou *${qtd}x Madeira* comum.`;
        }

        p.materiais[item] = (p.materiais[item] || 0) + qtd;
        
        let ganhoXp = 10;
        if (p.buff_xp_ate) { if (Date.now() <= p.buff_xp_ate) ganhoXp *= (p.buff_xp_valor || 2); else delete p.buff_xp_ate; }
        if (p.guilda && db.guildas && db.guildas[p.guilda] && db.guildas[p.guilda].buff_xp) {
            ganhoXp += Math.floor(ganhoXp * (db.guildas[p.guilda].buff_xp / 100));
        }
        p.xp += ganhoXp;
        p.cd_lenhar = Date.now();

        // CHECK DE QUEST (Importante: O nome da ação deve bater com o 'alvo' no constantes.js)
        verificarQuest(p, 'coleta_madeira', sock, from, db);

        fs.writeJsonSync(playersPath, db);
        return sock.sendMessage(from, { text: msg });
    }

    // 🎣 --- PESCAR ---
    if (command === 'pescar') {
        let tempo = checkCooldown('pescar');
        if (tempo > 0) return sock.sendMessage(from, { text: `⏳ Os peixes sumiram. Espere ${tempo}s.` });

        if (!p.materiais) p.materiais = {};
        let sorte = Math.random();

        if (sorte < 0.0001) {
            let armaSecreta = "Tridente de Poseidon (LENDÁRIA)";
            if (p.classe === 'necromante') armaSecreta = "Foice do Leviatã (LENDÁRIA)";
            p.equip = { nome: armaSecreta, atk: 500, def: 100, hp: 500 };
            fs.writeJsonSync(playersPath, db);
            return sock.sendMessage(from, { text: `🌊😱 *O MAR TREMEU...*\nVocê pescou algo divino: *${armaSecreta}*!` });
        }

        let item = "", msg = "";
        if (sorte < 0.10) { item = "bota_velha"; msg = "👢 Uma bota velha..."; }
        else if (sorte < 0.30) { item = "peixe_raro"; msg = "🐠 Peixe Dourado (Vale Ouro!)"; }
        else { item = "peixe"; msg = "🐟 Peixe Comum"; }

        if (item !== "bota_velha") {
            p.materiais[item] = (p.materiais[item] || 0) + 1;
        }

        let ganhoXp = 15;
        if (p.buff_xp_ate) { if (Date.now() <= p.buff_xp_ate) ganhoXp *= (p.buff_xp_valor || 2); else delete p.buff_xp_ate; }
        if (p.guilda && db.guildas && db.guildas[p.guilda] && db.guildas[p.guilda].buff_xp) {
            ganhoXp += Math.floor(ganhoXp * (db.guildas[p.guilda].buff_xp / 100));
        }
        p.xp += ganhoXp;
        p.cd_pescar = Date.now();
        
        // CHECK DE QUEST
        verificarQuest(p, 'coleta_peixe', sock, from, db);

        fs.writeJsonSync(playersPath, db);
        await sock.sendMessage(from, { text: `🎣 Pesca: ${msg}` });
        return true;
    }

    // 🌿 --- COLETAR ERVAS ---
    if (command === 'coletar') {
        let tempo = checkCooldown('coletar');
        if (tempo > 0) return sock.sendMessage(from, { text: `⏳ Espere ${tempo}s para coletar.` });

        if (!p.materiais) p.materiais = {};

        let sorte = Math.random();
        let item = "";
        let qtd = Math.floor(Math.random() * 3) + 1;

        if (sorte < 0.25) item = "erva_vida";
        else if (sorte < 0.50) item = "erva_mana";
        else if (sorte < 0.75) item = "raiz_pedra";
        else item = "flor_fogo";

        p.materiais[item] = (p.materiais[item] || 0) + qtd;
        
        let ganhoXp = 5;
        if (p.buff_xp_ate) { if (Date.now() <= p.buff_xp_ate) ganhoXp *= (p.buff_xp_valor || 2); else delete p.buff_xp_ate; }
        if (p.guilda && db.guildas && db.guildas[p.guilda] && db.guildas[p.guilda].buff_xp) {
            ganhoXp += Math.floor(ganhoXp * (db.guildas[p.guilda].buff_xp / 100));
        }
        p.xp += ganhoXp;
        p.cd_coletar = Date.now();

        let nomeBonito = NOMES_ERVAS[item] || item;
        
        // CHECK DE QUEST
        // Aqui usei 'coleta_erva' genérico. Se quiser específico por tipo, teria que mudar a lógica.
        verificarQuest(p, 'coleta_erva', sock, from, db);

        fs.writeJsonSync(playersPath, db);
        return sock.sendMessage(from, { text: `🌿 Você explorou a mata e achou:\n${qtd}x *${nomeBonito.toUpperCase()}*` });
    }

    // 🧪 --- ALQUIMIA (CRAFT) ---
    if (command === 'alquimia') {
        if (!args[0]) {
            let menu = `🧪 *MESA DE ALQUIMIA*\n_Misture ervas e crie poder._\n\n`;
            for (let k in POCOES) {
                let po = POCOES[k];
                if (po.req) {
                    let reqs = Object.entries(po.req).map(([m, q]) => `${q}x ${m}`).join(', ');
                    menu += `⚗️ *${po.nome}*\n   📝 ${po.desc}\n   🛒 Req: ${reqs}\n   👉 .alquimia ${k}\n\n`;
                }
            }
            return sock.sendMessage(from, { text: menu });
        }

        let idPot = args[0].toLowerCase();
        let receita = POCOES[idPot];

        if (!receita || !receita.req) return sock.sendMessage(from, { text: "❌ Poção desconhecida ou não fabricável." });

        let mats = p.materiais || {};
        let pode = true;
        for (let m in receita.req) {
            if ((mats[m] || 0) < receita.req[m]) pode = false;
        }

        if (pode) {
            for (let m in receita.req) {
                mats[m] -= receita.req[m];
                if(mats[m] <= 0) delete mats[m];
            }
            mats[idPot] = (mats[idPot] || 0) + 1;
            
            let ganhoXp = 20;
            if (p.buff_xp_ate) { if (Date.now() <= p.buff_xp_ate) ganhoXp *= (p.buff_xp_valor || 2); else delete p.buff_xp_ate; }
            if (p.guilda && db.guildas && db.guildas[p.guilda] && db.guildas[p.guilda].buff_xp) {
                ganhoXp += Math.floor(ganhoXp * (db.guildas[p.guilda].buff_xp / 100));
            }
            p.xp += ganhoXp;

            fs.writeJsonSync(playersPath, db);
            return sock.sendMessage(from, { text: `⚗️ *SUCESSO!* A mistura ferveu...\nVocê criou 1x *${receita.nome}*!` });
        } else {
            return sock.sendMessage(from, { text: "❌ Ingredientes insuficientes." });
        }
    }

    return false;
}

module.exports = { comandosTrabalho };
