// 📂 src/comandos/admin.js
const fs = require("fs-extra");
const { DUNGEON_DATA } = require("../dados/constantes");

// Carrega as configurações do arquivo de config
const CONFIG = require("../config");

async function comandosAdmin(sock, from, message, db, user, command, args, playersPath) {
    // 🔒 SEGURANÇA: Apenas o dono pode usar comandos de admin
    const isOwner = user === CONFIG.NUMERO_DONO || message.key.fromMe;
    if (!isOwner) return false;

    let p = db[user];

    // ==========================================================
    // 😈 TROLL / ASSUSTAR JOGADORES
    // ==========================================================
    if (command === "terremoto") {
        let count = 0;
        for (let jid in db) {
            // Ignora a conta do bot/guildas e só mexe em jogadores que existem
            if (db[jid] && typeof db[jid] === 'object' && db[jid].nivel) {
                db[jid].hp = 1;
                db[jid].mp = 1;
                count++;
            }
        }
        fs.writeJsonSync(playersPath, db);
        return sock.sendMessage(from, { text: `🌍 *TERREMOTO GLOBAL!* 🌍\n\nA terra tremeu e *${count} jogadores* quase morreram!\nTodos estão com 1 de HP e 1 de MP agora.` });
    }

    if (command === "matar") {
        let alvoId = null;
        let mencao = message?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
        if (mencao) {
            alvoId = mencao;
        } else if (args.length > 0) {
            let busca = args.join(" ").toLowerCase();
            let achou = false;
            for (let jid in db) {
                if (db[jid] && typeof db[jid] === 'object' && db[jid].nome && db[jid].nome.toLowerCase() === busca) {
                    alvoId = jid; achou = true; break;
                }
            }
            if (!achou) {
                for (let jid in db) {
                    if (db[jid] && typeof db[jid] === 'object' && db[jid].nome && db[jid].nome.toLowerCase().includes(busca)) {
                        alvoId = jid; break;
                    }
                }
            }
        }

        if (!alvoId || !db[alvoId]) {
            return sock.sendMessage(from, { text: `❌ Não encontrei ninguém para matar. Tente usar a menção (@user) ou o nome.` });
        }

        db[alvoId].hp = 0;
        fs.writeJsonSync(playersPath, db);
        let nomeAlvo = db[alvoId].nome || 'O jogador';
        return sock.sendMessage(from, { text: `🥀 *ASSASSINATO DIVINO!* 🥀\n\n${nomeAlvo} sofreu a ira dos deuses e morreu instantaneamente!` });
    }

    if (command === "reviver") {
        let alvoId = null;
        let mencao = message?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
        if (mencao) {
            alvoId = mencao;
        } else if (args.length > 0) {
            let busca = args.join(" ").toLowerCase();
            let achou = false;
            for (let jid in db) {
                if (db[jid] && typeof db[jid] === 'object' && db[jid].nome && db[jid].nome.toLowerCase() === busca) {
                    alvoId = jid; achou = true; break;
                }
            }
            if (!achou) {
                for (let jid in db) {
                    if (db[jid] && typeof db[jid] === 'object' && db[jid].nome && db[jid].nome.toLowerCase().includes(busca)) {
                        alvoId = jid; break;
                    }
                }
            }
        }

        if (!alvoId || !db[alvoId]) {
            return sock.sendMessage(from, { text: `❌ Não encontrei ninguém para reviver. Tente usar a menção (@user) ou o nome.` });
        }

        db[alvoId].hp = db[alvoId].maxHp || 100;
        fs.writeJsonSync(playersPath, db);
        let nomeAlvo = db[alvoId].nome || 'O jogador';
        return sock.sendMessage(from, { text: `✨ *MILAGRE!* ✨\n\nAi meu deus, me desculpa ${nomeAlvo}!! 😭 Foi sem querer, foi um acidente eu juro!!!\nVocê foi revivido(a) e curado(a) com sucesso!` });
    }

    // ==========================================================
    // 🛠️ FERRAMENTAS DE DEV / TESTE (.gm)
    // ==========================================================
    if (command === "gm") {
        let acao = args[0]?.toLowerCase();

        if (['novato', 'lvl1', 'chaves', 'boss', 'reset'].includes(acao) && !p) {
            return sock.sendMessage(from, { text: "❌ Crie sua conta com .classe antes de usar esta ferramenta." });
        }

        switch (acao) {
            case "god": {
                // 1. Menção (@user em grupo)
                // 2. Número direto: .gm god 5511999999999
                // 3. Sem argumento: aplica em si mesmo
                let mencao = message.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
                let numArg = args[1] ? args[1].replace(/\D/g, '') : null; // remove não-dígitos
                let alvo = mencao || (numArg ? `${numArg}@s.whatsapp.net` : user);
                // Tenta também com @lid se não achar com @s.whatsapp.net
                let alvoDados = db[alvo] || (numArg ? db[`${numArg}@lid`] : null);
                if (!alvoDados) return sock.sendMessage(from, { text: `❌ Usuário não tem conta no RPG.\nUse *.gm god @menção* (grupo) ou *.gm god [número]* (privado).` });

                alvoDados.nivel = 100;
                alvoDados.xp = 0;
                alvoDados.str = 999; alvoDados.int = 999; alvoDados.dex = 999; alvoDados.vit = 999;
                alvoDados.hp = 10000; alvoDados.maxHp = 10000;
                alvoDados.mp = 10000;
                alvoDados.moedas = 1000000;
                fs.writeJsonSync(playersPath, db);

                let nomeAlvo = alvoDados.nome || alvo.split("@")[0];
                let msg = alvo === user
                    ? "⚡ *GOD MODE ATIVADO* ⚡\nStatus Maximizados."
                    : `⚡ *GOD MODE* aplicado em *${nomeAlvo}*!`;
                return sock.sendMessage(from, { text: msg });
            }
            case "novato":
            case "lvl1":
                p.nivel = CONFIG.INITIAL_PLAYER_LEVEL;
                p.xp = 0;
                p.str = 5; p.int = 5; p.dex = 5; p.vit = 5;
                p.hp = 150; p.maxHp = 150;
                p.mp = 50;
                p.moedas = CONFIG.INITIAL_PLAYER_GOLD;
                fs.writeJsonSync(playersPath, db);
                return sock.sendMessage(from, { text: "👶 *MODO NOVATO:* Seus status foram resetados para o Nível 1." });
            case "chaves":
                if (!p.materiais) p.materiais = {};
                let log = "🔑 *CHAVES ADICIONADAS:*\n";
                if (DUNGEON_DATA) {
                    for (let dg in DUNGEON_DATA) {
                        let chave = DUNGEON_DATA[dg].chave;
                        p.materiais[chave] = (p.materiais[chave] || 0) + 10;
                        log += `+10 ${chave}\n`;
                    }
                } else {
                    p.materiais["chave_esqueleto"] = 10;
                    log += "+10 chave_esqueleto (Fallback)";
                }
                fs.writeJsonSync(playersPath, db);
                return sock.sendMessage(from, { text: log });
            case "boss":
                if (!p.dungeon_estado) return sock.sendMessage(from, { text: "❌ Entre numa dungeon primeiro." });
                p.dungeon_estado.sala = p.dungeon_estado.maxSalas;
                fs.writeJsonSync(playersPath, db);
                return sock.sendMessage(from, { text: "⏩ *WARP:* Teleportado para a Sala do Chefe!" });
            case "reset":
                delete p.combate;
                delete p.dungeon_estado;
                p.hp = p.maxHp;
                fs.writeJsonSync(playersPath, db);
                return sock.sendMessage(from, { text: "🔄 Estado resetado (Saiu de combate/dungeon)." });
            default:
                let menu = `🛠️ *DEV TOOLS*\n.gm god | .gm novato\n.gm chaves | .gm boss | .gm reset`;
                return sock.sendMessage(from, { text: menu });
        }
    }

    // ==========================================================
    // 👑 ADMINISTRAÇÃO CLÁSSICA
    // ==========================================================
    if (command === "admin") {
        let txt = `👑 *PAINEL ADMIN*

👉 .dar @user [item] [qtd]
👉 .gold @user [qtd]
👉 .xp @user [qtd]
👉 .reiniciar
👉 .gm (Ferramentas Dev)

🛑 *PERMISSÕES*
👉 .manutencao on|off
👉 .banir | .desbanir @user
👉 .whitelist add|remove @user`;
        return sock.sendMessage(from, { text: txt });
    }

    if (command === "dar") {
        let mencao = message.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
        let item = args[1];
        let qtd = args[2] === undefined ? NaN : Number(args[2]);

        if (!mencao || !db[mencao]) return sock.sendMessage(from, { text: "❌ Marque um usuário válido." });
        if (!item) return sock.sendMessage(from, { text: "❌ Diga o item a ser dado." });
        if (!Number.isSafeInteger(qtd) || qtd <= 0) return sock.sendMessage(from, { text: "❌ Quantidade inválida." });
        
        if (!db[mencao].materiais) db[mencao].materiais = {};
        db[mencao].materiais[item] = (db[mencao].materiais[item] || 0) + qtd;
        fs.writeJsonSync(playersPath, db);
        return sock.sendMessage(from, { text: `👑 Enviado ${qtd}x *${item}* para ${db[mencao].nome || mencao.split("@")[0]}.` });
    }

    if (command === "gold") {
        let mencao = message.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
        let valor = args[1] === undefined ? NaN : Number(args[1]);

        if (!mencao || !db[mencao]) return sock.sendMessage(from, { text: "❌ Marque um usuário válido." });
        if (!Number.isSafeInteger(valor)) return sock.sendMessage(from, { text: "❌ Informe um valor inteiro." });

        db[mencao].moedas = (db[mencao].moedas || 0) + valor;
        fs.writeJsonSync(playersPath, db);
        return sock.sendMessage(from, { text: `👑 ${valor > 0 ? 
`+${valor}` : valor}g para ${db[mencao].nome || mencao.split("@")[0]}.` });
    }

    if (command === "xp") {
        let mencao = message.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
        let valor = args[1] === undefined ? NaN : Number(args[1]);

        if (!mencao || !db[mencao]) return sock.sendMessage(from, { text: "❌ Marque um usuário válido." });
        if (!Number.isSafeInteger(valor) || valor <= 0) return sock.sendMessage(from, { text: "❌ Informe um valor de XP inteiro e positivo." });

        db[mencao].xp = (db[mencao].xp || 0) + valor;
        fs.writeJsonSync(playersPath, db);
        return sock.sendMessage(from, { text: `👑 +${valor} XP para ${db[mencao].nome || mencao.split("@")[0]}.` });
    }

    if (command === "reiniciar") {
        await sock.sendMessage(from, { text: "⚠️ *REBOOT SYSTEM...*" });
        process.exit(0);
    }

    // ==========================================================
    // 🛑 PERMISSÕES E SEGURANÇA
    // ==========================================================
    const permissoesPath = require('path').join(__dirname, '..', 'dados', 'permissoes.json');
    const lerPermissoes = () => fs.readJsonSync(permissoesPath);
    const salvarPermissoes = (data) => fs.writeJsonSync(permissoesPath, data, { spaces: 2 });
    
    // Pegar menção de forma segura
    const getMencao = () => message.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0];

    // Modo Manutenção (Apenas Dono)
    if (command === "manutencao" || command === "owneronly") {
        let p = lerPermissoes();
        let acao = args[0]?.toLowerCase();
        
        if (acao === "on") {
            p.ownerOnly = true;
            salvarPermissoes(p);
            return sock.sendMessage(from, { text: "🛑 *MODO MANUTENÇÃO ATIVADO*\nApenas o dono e pessoas na whitelist podem usar o bot." });
        } else if (acao === "off") {
            p.ownerOnly = false;
            salvarPermissoes(p);
            return sock.sendMessage(from, { text: "✅ *MODO MANUTENÇÃO DESATIVADO*\nTodos podem usar o bot agora." });
        } else {
            return sock.sendMessage(from, { text: `⚠️ Uso: *.manutencao on* ou *.manutencao off*\nStatus atual: ${p.ownerOnly ? "ATIVADO" : "DESATIVADO"}` });
        }
    }

    // Modo Dormir (Ativa Manutenção com mensagem customizada)
    if (command === "dormir") {
        let p = lerPermissoes();
        p.ownerOnly = true;
        salvarPermissoes(p);
        return sock.sendMessage(from, { text: "tropa eu vou dormir entao ativei o manutenção aqui. oq acharam de bug ou ideia de coisas novas pra botar, rebalancear, buff, debuff oq for coloquem a ideia ai" });
    }

    // Blacklist (Banir usuário)
    if (command === "banir" || command === "blacklist" || command === "ban") {
        let mencao = getMencao();
        if (!mencao) return sock.sendMessage(from, { text: "❌ Mencione alguém para banir do bot." });
        
        let p = lerPermissoes();
        if (mencao === CONFIG.NUMERO_DONO) return sock.sendMessage(from, { text: "❌ Você não pode banir o dono." });
        
        if (!p.blacklist) p.blacklist = [];
        if (!p.blacklist.includes(mencao)) {
            p.blacklist.push(mencao);
            salvarPermissoes(p);
            return sock.sendMessage(from, { text: `🚫 Usuário bloqueado com sucesso!\nPara desfazer, use .desbanir @user`, mentions: [mencao] });
        } else {
            return sock.sendMessage(from, { text: "⚠️ Esse usuário já está bloqueado." });
        }
    }

    // Remover da Blacklist
    if (command === "desbanir" || command === "unblacklist" || command === "unban") {
        let mencao = getMencao();
        if (!mencao) return sock.sendMessage(from, { text: "❌ Mencione alguém para desbanir." });
        
        let p = lerPermissoes();
        if (!p.blacklist) p.blacklist = [];
        
        if (p.blacklist.includes(mencao)) {
            p.blacklist = p.blacklist.filter(u => u !== mencao);
            salvarPermissoes(p);
            return sock.sendMessage(from, { text: `✅ Usuário desbanido! Ele já pode usar o bot novamente.`, mentions: [mencao] });
        } else {
            return sock.sendMessage(from, { text: "⚠️ Esse usuário não estava bloqueado." });
        }
    }

    // Whitelist (Permitir acesso mesmo em manutenção)
    if (command === "whitelist" || command === "wl") {
        let acao = args[0]?.toLowerCase();
        let mencao = getMencao();
        
        let p = lerPermissoes();
        if (!p.whitelist) p.whitelist = [];

        if (acao === "add") {
            if (!mencao) return sock.sendMessage(from, { text: "❌ Mencione alguém para adicionar à whitelist." });
            if (!p.whitelist.includes(mencao)) {
                p.whitelist.push(mencao);
                salvarPermissoes(p);
                return sock.sendMessage(from, { text: `🛡️ Usuário adicionado à Whitelist!\nEle poderá usar o bot mesmo em manutenção.`, mentions: [mencao] });
            } else {
                return sock.sendMessage(from, { text: "⚠️ Esse usuário já está na whitelist." });
            }
        } else if (acao === "remove" || acao === "remover" || acao === "del") {
            if (!mencao) return sock.sendMessage(from, { text: "❌ Mencione alguém para remover da whitelist." });
            if (p.whitelist.includes(mencao)) {
                p.whitelist = p.whitelist.filter(u => u !== mencao);
                salvarPermissoes(p);
                return sock.sendMessage(from, { text: `🗑️ Usuário removido da Whitelist!`, mentions: [mencao] });
            } else {
                return sock.sendMessage(from, { text: "⚠️ Esse usuário não estava na whitelist." });
            }
        } else {
            return sock.sendMessage(from, { text: `⚠️ Uso: *.whitelist add @user* ou *.whitelist remove @user*` });
        }
    }

    // Bloqueio de Grupo (Impede o bot de falar no grupo)
    if (command === "blockgroup" || command === "bloqueargrupo") {
        if (!from.endsWith('@g.us')) return sock.sendMessage(from, { text: "❌ Este comando só pode ser usado dentro de um grupo." });
        
        let p = lerPermissoes();
        if (!p.blockedGroups) p.blockedGroups = [];
        
        if (!p.blockedGroups.includes(from)) {
            p.blockedGroups.push(from);
            salvarPermissoes(p);
            return sock.sendMessage(from, { text: `🚫 *GRUPO BLOQUEADO!*\nO bot irá ignorar todas as mensagens enviadas neste grupo a partir de agora.\n(Use .unblockgroup para reverter)` });
        } else {
            return sock.sendMessage(from, { text: "⚠️ Este grupo já está bloqueado." });
        }
    }

    // Desbloqueio de Grupo
    if (command === "unblockgroup" || command === "desbloqueargrupo") {
        if (!from.endsWith('@g.us')) return sock.sendMessage(from, { text: "❌ Este comando só pode ser usado dentro de um grupo." });
        
        let p = lerPermissoes();
        if (!p.blockedGroups) p.blockedGroups = [];
        
        if (p.blockedGroups.includes(from)) {
            p.blockedGroups = p.blockedGroups.filter(g => g !== from);
            salvarPermissoes(p);
            return sock.sendMessage(from, { text: `✅ *GRUPO DESBLOQUEADO!*\nO bot voltou a ouvir comandos neste grupo.` });
        } else {
            return sock.sendMessage(from, { text: "⚠️ Este grupo não estava bloqueado." });
        }
    }

    return false;
}

module.exports = { comandosAdmin };
