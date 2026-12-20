// 📂 src/comandos/social.js
const fs = require('fs-extra');
const { CLASSES } = require('../dados/constantes');
const { calcularStatus } = require('../engine/sistemas');

// 👇 CONFIGURAÇÃO DAS GUILDAS (ADICIONADO AQUI PARA CORRIGIR O ERRO)
const GUILDA_CONFIG = {
    custoCriacao: 10000,
    xpLimits: { 
        1: 100, 2: 200, 3: 350, 4: 500, 5: 750, 
        10: 1500, 20: 3000, 50: 10000 
    }
};

async function comandosSocial(sock, from, message, db, user, command, args, climaGlobal, playersPath) {
    let p = db[user];
    
    // Pega o nome do Zap para usar na criação de conta
    const pushName = message.pushName || "Viajante"; 

    // 🛡️ --- CLASSE (CRIAR CONTA / EVOLUIR) ---
    if (command === 'classe') {
        let p = db[user];
        let escolha = args[0] ? args[0].toLowerCase() : null;

        if (p) {
            // Se já tem conta, checa se está tentando evoluir (Rebirth 1+)
            if (escolha && CLASSES[escolha] && CLASSES[escolha].req_rebirth) {
                if (p.rebirth < CLASSES[escolha].req_rebirth) {
                    return sock.sendMessage(from, { text: `❌ Você precisa ter Rebirth ${CLASSES[escolha].req_rebirth}+ para escolher ${escolha.toUpperCase()}.` });
                }
                
                if (CLASSES[escolha].base !== p.classe) {
                    return sock.sendMessage(from, { text: `❌ A classe ${escolha.toUpperCase()} é a evolução do ${CLASSES[escolha].base.toUpperCase()}. Você é um ${p.classe.toUpperCase()}.` });
                }

                // EVOLUIR!
                p.classe = escolha;
                
                // Dar as skills da nova classe
                const { CLASS_SKILLS } = require('../dados/constantes');
                let novasSkills = CLASS_SKILLS[escolha] || [];
                if (!p.skills_aprendidas) p.skills_aprendidas = [];
                
                novasSkills.forEach(ns => {
                    if (!p.skills_aprendidas.includes(ns)) p.skills_aprendidas.push(ns);
                });

                // Atualizar HP e MP baseados na nova classe
                let climaAtual = climaGlobal || "sol";
                let stats = calcularStatus(p, climaAtual);
                p.hp = stats.maxHp;
                p.mp = stats.maxMp;

                fs.writeJsonSync(playersPath, db);
                return sock.sendMessage(from, { text: `🌟 *EVOLUÇÃO ALCANÇADA!* 🌟\n\nVocê despertou seu verdadeiro poder e se tornou um *${escolha.toUpperCase()}*!\nUse *.treinar skills* para ver suas habilidades divinas.` });
            }

            // Mostra menu de evolução se tiver rebirth, senão avisa que já tem conta
            let t = `🛡️ *CLASSES & STATUS BASE*\n\n`;
            for (let c in CLASSES) {
                let cl = CLASSES[c];
                if (!cl.req_rebirth) {
                    t += `🔹 *${c.toUpperCase()}* [${cl.tipo.toUpperCase()}]\n`;
                }
            }
            if (p.rebirth >= 1) {
                t += `\n🌟 *CLASSES DESPERTAS (Rebirth 1+)* 🌟\n`;
                for (let c in CLASSES) {
                    let cl = CLASSES[c];
                    if (cl.req_rebirth && cl.req_rebirth <= p.rebirth && cl.base === p.classe) {
                        t += `✨ *${c.toUpperCase()}* [Evolução de ${cl.base.toUpperCase()}]\n`;
                        t += `   ❤️ HP: ${cl.hp} | ⚔️ ATK: ${cl.atk} | 🛡️ DEF: ${cl.def}\n`;
                        t += `   📝 ${cl.desc}\n\n`;
                    }
                }
                return sock.sendMessage(from, { text: `❌ Você já é um ${p.classe.toUpperCase()}.\n\n` + t + `👉 Use: .classe [nome] para evoluir sua classe.` });
            } else {
                return sock.sendMessage(from, { text: `❌ Você já é um ${p.classe.toUpperCase()}. Para resetar use .rebirth (Nvl 50)` });
            }
        }

        if (!escolha) {
            let t = `🛡️ *CLASSES & STATUS BASE*\n\n`;
            for (let c in CLASSES) {
                let cl = CLASSES[c];
                if (!cl.req_rebirth) {
                    t += `🔹 *${c.toUpperCase()}* [${cl.tipo.toUpperCase()}]\n`;
                    t += `   ❤️ HP: ${cl.hp} | ⚔️ ATK: ${cl.atk} | 🛡️ DEF: ${cl.def}\n`;
                    t += `   📝 ${cl.desc}\n\n`;
                }
            }
            return sock.sendMessage(from, { text: t + "👉 Use: .classe [nome]" });
        }
        
        if (!CLASSES[escolha] || CLASSES[escolha].req_rebirth) return sock.sendMessage(from, { text: "⚠️ Classe inválida! Escolha uma classe base válida (Não evoluída)." });
        
        // CRIAÇÃO DO NOVO JOGADOR
        db[user] = {
            nome: pushName, 
            classe: escolha,
            rebirth: 0, 
            nivel: 1, 
            xp: 0, 
            moedas: 100, 
            pontos: 5,
            local: 'floresta', // Começa na floresta
            str: 5, int: 5, dex: 5, vit: 5,
            hp: 100, mp: 50,
            materiais: {}, 
            missao: null,
            equip: { nome: "Mãos Nuas", atk: 0, def: 0 },
            guilda: null,
            pet: null
        };

        // Calcula status iniciais para encher a barra de vida
        // (Usa 'sol' como padrão caso climaGlobal não venha, pra não bugar)
        let climaAtual = climaGlobal || "sol";
        let stats = calcularStatus(db[user], climaAtual);
        db[user].hp = stats.maxHp;
        db[user].mp = stats.maxMp;

        fs.writeJsonSync(playersPath, db);
        return sock.sendMessage(from, { text: `✅ *CONTA CRIADA!* \nBem-vindo, ${pushName}! Você é um ${escolha.toUpperCase()}.\n\nUse *.explorar* para começar!` });
    }

    // 🏷️ .SETNICK (Mudar Nome)
    if (command === 'setnick') {
        if (!db[user]) return sock.sendMessage(from, { text: "❌ Crie sua conta primeiro com .classe" });
        
        if (!args[0]) {
            return sock.sendMessage(from, { text: "✍️ Use: *.setnick [Novo Nome]*\nEx: .setnick Rei dos Magos" });
        }

        let novoNome = args.join(' ');
        if (novoNome.length > 25) return sock.sendMessage(from, { text: "❌ Nome muito longo! Máximo 25 letras." });

        db[user].nome = novoNome;
        fs.writeJsonSync(playersPath, db);
        
        return sock.sendMessage(from, { text: `✅ Identidade atualizada!\nAgora você é: *${novoNome}*` });
    }
    
    // 🏆 --- RANKING (TOP 10) ---
    if (command === 'ranking' || command === 'top') {
        let lista = Object.values(db);
        lista = lista.filter(p => p.nivel && p.nome); // Filtra contas válidas

        // Ordena: Maior Poder > Maior Nível
        lista.sort((a, b) => {
            let poderA = (a.str || 0) + (a.int || 0);
            let poderB = (b.str || 0) + (b.int || 0);
            if (poderB !== poderA) return poderB - poderA;
            if (b.nivel !== a.nivel) return b.nivel - a.nivel;
            return (b.xp || 0) - (a.xp || 0);
        });

        let top10 = lista.slice(0, 10);
        let text = `🏆 *RANKING DOS MONARCAS* 🏆\n_Os mais poderosos do reino_\n\n`;

        top10.forEach((p, i) => {
            let medalha = '▫️';
            if (i === 0) medalha = '🥇';
            if (i === 1) medalha = '🥈';
            if (i === 2) medalha = '🥉';
            
            // Tratamento de erro pra str/int indefinido
            let poder = (p.str || 0) + (p.int || 0); 
            text += `${medalha} ${i+1}º *${p.nome}*\n`;
            text += `   🏅 ${(p.classe || 'Sem classe').toUpperCase()} | Nvl ${p.nivel} | ⚔️ Poder: ${poder}\n`;
        });

        if (db[user]) {
            let minhaPosicao = lista.findIndex(p => p.nome === db[user].nome) + 1;
            text += `\n👤 *Sua Posição:* ${minhaPosicao}º Lugar`;
        }

        return sock.sendMessage(from, { text: text });
    }

    // 🛡️ --- COMANDOS DE GUILDA (GERAL) ---
    if (command === 'guilda') {
        if (!db[user]) return sock.sendMessage(from, { text: "❌ Crie conta." });
        let p = db[user];

        if (!db.guildas) db.guildas = {};

        let acao = args[0]?.toLowerCase();

        // 1. MENU DA GUILDA
        if (!acao) {
            if (!p.guilda) {
                return sock.sendMessage(from, { text: `🛡️ *SISTEMA DE GUILDAS*\n\nVocê não tem clã.\n👉 .guilda criar [nome] (Custa ${GUILDA_CONFIG.custoCriacao}g)\n👉 .guilda entrar [nome]\n👉 .guilda lista (Ver todas)` });
            } else {
                let g = db.guildas[p.guilda];
                if (!g) { p.guilda = null; return sock.sendMessage(from, { text: "❌ Sua guilda foi deletada." }); }
                
                let capacidadeMax = g.capacidade || 5;
                let menu = `🛡️ *${g.nome.toUpperCase()}* 🛡️\n`;
                menu += `👑 Líder: ${g.liderNome}\n`;
                menu += `👥 Membros: ${g.membros.length}/${capacidadeMax}\n`;
                menu += `💰 Cofre: ${g.cofre}g\n`;
                menu += `📜 Quests Ativas: ${g.quests ? g.quests.length : 0}\n\n`;
                menu += `🌟 *BUFFS ATIVOS*\n`;
                menu += `📈 XP Bônus: +${g.buff_xp || 0}%\n`;
                menu += `💵 Ouro Bônus: +${g.buff_dinheiro || 0}%\n\n`;
                menu += `👉 .guilda sair\n👉 .guilda depositar [valor]\n`;
                menu += `👉 .guilda quests (Ver missões)\n`;
                menu += `👉 .guilda buffs (Evoluir a Guilda)\n`;
                
                if (user === g.liderId || (g.viceLideres && g.viceLideres.includes(user))) {
                    menu += `\n👮 *MENU DE GESTÃO*\n👉 .guilda nova_quest [mob] [qtd] [xp] [ouro]\n👉 .guilda upar [capacidade/xp/dinheiro]\n`;
                    if (user === g.liderId) menu += `👉 .guilda sair (Apagar Guilda)`;
                }
                return sock.sendMessage(from, { text: menu });
            }
        }

        // 2. CRIAR GUILDA
        if (acao === 'criar') {
            if (p.guilda) return sock.sendMessage(from, { text: "❌ Saia da sua guilda atual primeiro." });
            let nomeGuilda = args[1];
            if (!nomeGuilda) return sock.sendMessage(from, { text: "⚠️ Escolha um nome. Ex: .guilda criar Dragões" });
            
            if (db.guildas[nomeGuilda]) return sock.sendMessage(from, { text: "❌ Já existe uma guilda com esse nome." });
            if (p.moedas < GUILDA_CONFIG.custoCriacao) return sock.sendMessage(from, { text: `❌ Falta Ouro. Custa ${GUILDA_CONFIG.custoCriacao}g.` });

            p.moedas -= GUILDA_CONFIG.custoCriacao;
            p.guilda = nomeGuilda;
            
            db.guildas[nomeGuilda] = {
                nome: nomeGuilda,
                liderId: user,
                liderNome: p.nome,
                viceLideres: [],
                membros: [user],
                cofre: 0,
                quests: [],
                nivel: 1,
                buff_xp: 0,
                buff_dinheiro: 0,
                capacidade: 5
            };
            
            fs.writeJsonSync(playersPath, db);
            return sock.sendMessage(from, { text: `🛡️ *GUILDA FUNDADA!* \nBem-vindo à liderança da *${nomeGuilda}*!` });
        }

        // 3. ENTRAR NA GUILDA
        if (acao === 'entrar') {
            if (p.guilda) return sock.sendMessage(from, { text: "❌ Você já tem guilda." });
            let nomeAlvo = args[1];
            let g = db.guildas[nomeAlvo];
            
            if (!g) return sock.sendMessage(from, { text: "❌ Guilda não encontrada." });
            
            // Corrige se a guilda antiga não tiver os novos atributos
            let capacidadeMax = g.capacidade || 5;
            if (g.membros.length >= capacidadeMax) {
                return sock.sendMessage(from, { text: `❌ Esta guilda está lotada! (Máx: ${capacidadeMax} membros).` });
            }
            
            g.membros.push(user);
            p.guilda = nomeAlvo;
            
            fs.writeJsonSync(playersPath, db);
            return sock.sendMessage(from, { text: `🛡️ Você entrou na guilda *${g.nome}*!` });
        }

        // 4. DEPOSITAR NO COFRE
        if (acao === 'depositar') {
            if (!p.guilda) return sock.sendMessage(from, { text: "❌ Você não está em uma guilda." });
            let valor = args[1] === undefined ? NaN : Number(args[1]);
            if (!Number.isSafeInteger(valor) || valor <= 0) return sock.sendMessage(from, { text: "⚠️ Digite um valor inteiro maior que zero." });
            if (p.moedas < valor) return sock.sendMessage(from, { text: "❌ Ouro insuficiente." });

            const guilda = db.guildas[p.guilda];
            if (!guilda) {
                p.guilda = null;
                fs.writeJsonSync(playersPath, db);
                return sock.sendMessage(from, { text: "❌ Sua guilda não existe mais. Seu vínculo foi removido." });
            }
            p.moedas -= valor;
            guilda.cofre = (guilda.cofre || 0) + valor;
            
            fs.writeJsonSync(playersPath, db);
            return sock.sendMessage(from, { text: `✅ Doou ${valor}g para o cofre da guilda.` });
        }

        // 5. LISTA DE GUILDAS
        if (acao === 'lista') {
            let lista = Object.keys(db.guildas).join('\n🔹 ');
            return sock.sendMessage(from, { text: `🛡️ *GUILDAS DO SERVIDOR*\n\n🔹 ${lista || "Nenhuma..."}` });
        }
        
        // 6. SAIR
        if (acao === 'sair') {
            if (!p.guilda) return sock.sendMessage(from, { text: "❌ Você não está em uma guilda." });
            let g = db.guildas[p.guilda];
            if (!g) { p.guilda = null; fs.writeJsonSync(playersPath, db); return sock.sendMessage(from, { text: "❌ Sua guilda não existe mais. Seu vínculo foi removido." }); }

            // Remove da lista de membros
            g.membros = g.membros.filter(m => m !== user);
            p.guilda = null;
            
            // Se o líder sair, a guilda acaba
            if (user === g.liderId) {
                delete db.guildas[g.nome];
                
                // Remove a guilda de todos os ex-membros (limpeza)
                Object.values(db).forEach(jogador => {
                    if (jogador.guilda === g.nome) jogador.guilda = null;
                });

                fs.writeJsonSync(playersPath, db);
                return sock.sendMessage(from, { text: "🛡️ O Líder saiu. A guilda foi dissolvida." });
            }

            fs.writeJsonSync(playersPath, db);
            return sock.sendMessage(from, { text: "🛡️ Você saiu da guilda." });
        }

        // 7. CRIAR QUEST (Apenas Líder)
        if (acao === 'nova_quest' || acao === 'quest_criar') {
            if (!p.guilda) return sock.sendMessage(from, { text: "❌ Você não está em uma guilda." });
            let g = db.guildas[p.guilda];
            if (!g) { p.guilda = null; fs.writeJsonSync(playersPath, db); return sock.sendMessage(from, { text: "❌ Sua guilda não existe mais." }); }
            if (user !== g.liderId) return sock.sendMessage(from, { text: "🚫 Apenas o Líder pode criar missões." });

            // Sintaxe: .guilda nova_quest slime 10 100 200 1
            let mobAlvo = args[1]?.toLowerCase();
            let qtdAlvo = args[2] === undefined ? NaN : Number(args[2]);
            let xpPremio = args[3] === undefined ? NaN : Number(args[3]);
            let ouroPremio = args[4] === undefined ? NaN : Number(args[4]);
            let nivelReq = args[5] === undefined ? NaN : Number(args[5]);

            if (!mobAlvo || ![qtdAlvo, xpPremio, ouroPremio, nivelReq].every(Number.isSafeInteger) || qtdAlvo <= 0 || xpPremio <= 0 || ouroPremio <= 0 || nivelReq <= 0) {
                return sock.sendMessage(from, { text: `⚠️ *CRIAR QUEST CUSTOMIZADA*\n\nUse: .guilda nova_quest [mob] [qtd] [xp] [ouro] [nivel]\n\nEx: .guilda nova_quest slime 10 50 100 1` });
            }

            let limiteXP = GUILDA_CONFIG.xpLimits[nivelReq] || (nivelReq * 100); 
            if (xpPremio > limiteXP) {
                 return sock.sendMessage(from, { text: `🚫 *XP ILEGAL!* Máximo para Nvl ${nivelReq} é ${limiteXP} XP.` });
            }

            if (g.cofre < ouroPremio) {
                return sock.sendMessage(from, { text: `❌ *FALÊNCIA!* O cofre tem ${g.cofre}g. Você precisa de ${ouroPremio}g.` });
            }

            if (!g.quests) g.quests = [];
            g.quests.push({
                id: Date.now(),
                alvo: mobAlvo,
                qtd: qtdAlvo,
                xp: xpPremio,
                ouro: ouroPremio,
                nivel: nivelReq,
                desc: `O Líder ordenou: Matem ${qtdAlvo}x ${mobAlvo}!`
            });

            fs.writeJsonSync(playersPath, db);
            return sock.sendMessage(from, { text: `📜 *QUEST PUBLICADA!*\nAlvo: ${mobAlvo}\nPrêmio: ${ouroPremio}g | ${xpPremio} XP` });
        }

        // 8. LISTAR E ACEITAR QUESTS
        if (acao === 'quests') {
            if (!p.guilda) return sock.sendMessage(from, { text: "❌ Você não está em uma guilda." });
            let g = db.guildas[p.guilda];
            if (!g) { p.guilda = null; fs.writeJsonSync(playersPath, db); return sock.sendMessage(from, { text: "❌ Sua guilda não existe mais." }); }

            if (!args[1]) {
                if (!g.quests || g.quests.length === 0) return sock.sendMessage(from, { text: "💤 Nenhuma missão ativa." });
                
                let t = `📜 *QUADRO DE AVISOS: ${g.nome}*\n\n`;
                g.quests.forEach((q, i) => {
                    t += `🔸 [ID: ${i}] *Caçada ao ${q.alvo.toUpperCase()}*\n`;
                    t += `   🎯 Matar: ${q.qtd}\n`;
                    t += `   💰 ${q.ouro}g | ✨ ${q.xp} XP | 📊 Nvl ${q.nivel}\n`;
                    t += `   👉 .guilda quests aceitar ${i}\n\n`;
                });
                return sock.sendMessage(from, { text: t });
            }

            if (args[1] === 'aceitar') {
                let idIndex = args[2] === undefined ? NaN : Number(args[2]);
                if (!Number.isSafeInteger(idIndex) || idIndex < 0) return sock.sendMessage(from, { text: "❌ Informe o número de uma missão listado em .guilda quests." });
                if (!g.quests) return sock.sendMessage(from, { text: "❌ Esta guilda não tem missões ativas." });
                let q = g.quests[idIndex];
                
                if (!q) return sock.sendMessage(from, { text: "❌ Quest não existe." });
                if (p.missao) return sock.sendMessage(from, { text: "⚠️ Você já tem uma missão ativa." });
                
                p.missao = { 
                    alvo: q.alvo, 
                    qtd: q.qtd, 
                    premio: q.ouro, 
                    xp: q.xp,
                    isGuilda: true,
                    guildaNome: g.nome
                };
                
                fs.writeJsonSync(playersPath, db);
                return sock.sendMessage(from, { text: `✅ Missão da Guilda aceita!\nHonre o clã ${g.nome}!` });
            }
        }

        // 9. VER BUFFS E CAPACIDADE
        if (acao === 'buffs') {
            if (!p.guilda) return sock.sendMessage(from, { text: "❌ Você não está em uma guilda." });
            let g = db.guildas[p.guilda];
            if (!g) { p.guilda = null; fs.writeJsonSync(playersPath, db); return sock.sendMessage(from, { text: "❌ Sua guilda não existe mais." }); }
            
            let capAtual = g.capacidade || 5;
            let xpAtual = g.buff_xp || 0;
            let dinAtual = g.buff_dinheiro || 0;
            
            let custoCap = (capAtual - 4) * 50000;
            let custoXp = (xpAtual === 100) ? 'MÁX' : ((Math.floor(xpAtual / 5) + 1) * 20000) + 'g';
            let custoDin = (dinAtual === 100) ? 'MÁX' : ((Math.floor(dinAtual / 5) + 1) * 20000) + 'g';

            let msg = `🌟 *ÁRVORE DE HABILIDADES DA GUILDA* 🌟\n\n`;
            msg += `📈 *Bônus de XP:* +${xpAtual}%\n`;
            msg += `   ↳ Próximo nível: ${custoXp}\n\n`;
            msg += `💵 *Bônus de Ouro:* +${dinAtual}%\n`;
            msg += `   ↳ Próximo nível: ${custoDin}\n\n`;
            msg += `👥 *Capacidade de Membros:* ${capAtual}\n`;
            msg += `   ↳ Próximo nível (+1 slot): ${custoCap}g\n\n`;
            msg += `_Use .guilda upar [xp/dinheiro/capacidade] (Apenas Líder/Vice)_`;
            
            return sock.sendMessage(from, { text: msg });
        }

        // 10. UPAR BUFFS/CAPACIDADE (Líder ou Vice)
        if (acao === 'upar') {
            if (!p.guilda) return sock.sendMessage(from, { text: "❌ Você não está em uma guilda." });
            let g = db.guildas[p.guilda];
            if (!g) { p.guilda = null; fs.writeJsonSync(playersPath, db); return sock.sendMessage(from, { text: "❌ Sua guilda não existe mais." }); }
            
            if (user !== g.liderId && (!g.viceLideres || !g.viceLideres.includes(user))) {
                return sock.sendMessage(from, { text: "🚫 Apenas o Líder ou Vice-Líder podem usar o cofre para upar a guilda." });
            }

            let tipo = args[1]?.toLowerCase();
            if (!['xp', 'dinheiro', 'capacidade'].includes(tipo)) {
                return sock.sendMessage(from, { text: "⚠️ Escolha o que upar: xp, dinheiro ou capacidade.\nEx: .guilda upar xp" });
            }

            if (tipo === 'capacidade') {
                g.capacidade = g.capacidade || 5;
                let custo = (g.capacidade - 4) * 50000;
                
                if (g.cofre < custo) return sock.sendMessage(from, { text: `❌ Cofre insuficiente! Custa ${custo}g.` });
                
                g.cofre -= custo;
                g.capacidade += 1;
                fs.writeJsonSync(playersPath, db);
                return sock.sendMessage(from, { text: `✅ *CAPACIDADE AUMENTADA!* \nA guilda agora suporta ${g.capacidade} membros.` });
            }

            if (tipo === 'xp') {
                g.buff_xp = g.buff_xp || 0;
                if (g.buff_xp >= 100) return sock.sendMessage(from, { text: "❌ O Bônus de XP já está no MÁXIMO (100%)." });
                
                let custo = (Math.floor(g.buff_xp / 5) + 1) * 20000;
                if (g.cofre < custo) return sock.sendMessage(from, { text: `❌ Cofre insuficiente! Custa ${custo}g.` });
                
                g.cofre -= custo;
                g.buff_xp += 5;
                fs.writeJsonSync(playersPath, db);
                return sock.sendMessage(from, { text: `✅ *BUFF DE XP EVOLUÍDO!* \nBônus atual: +${g.buff_xp}% em todas as fontes.` });
            }

            if (tipo === 'dinheiro') {
                g.buff_dinheiro = g.buff_dinheiro || 0;
                if (g.buff_dinheiro >= 100) return sock.sendMessage(from, { text: "❌ O Bônus de Dinheiro já está no MÁXIMO (100%)." });
                
                let custo = (Math.floor(g.buff_dinheiro / 5) + 1) * 20000;
                if (g.cofre < custo) return sock.sendMessage(from, { text: `❌ Cofre insuficiente! Custa ${custo}g.` });
                
                g.cofre -= custo;
                g.buff_dinheiro += 5;
                fs.writeJsonSync(playersPath, db);
                return sock.sendMessage(from, { text: `✅ *BUFF DE OURO EVOLUÍDO!* \nBônus atual: +${g.buff_dinheiro}% em todas as fontes.` });
            }
        }
    }

    return false;
}

module.exports = { comandosSocial };
