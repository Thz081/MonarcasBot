// 📂 src/comandos/personagem.js
const fs = require('fs-extra');
const { PETS_DATA, CLASSES, RECEITAS, LOOT_ITEMS } = require('../dados/constantes');
const { calcularStatus } = require('../engine/sistemas');

async function comandosPersonagem(sock, from, message, db, user, command, args, climaGlobal, playersPath) {
    let p = db[user];
    if (!p) return false; // Se não tem conta, o index ou social avisa

    // 🐾 --- SISTEMA DE PETS ---
    if (command === 'pet' || command === 'pets') {
        if (!p.pet) {
            return sock.sendMessage(from, { text: "🐾 Você não tem um companheiro.\nVá na loja comprar um ovo: .loja" });
        }
        let id = p.pet;
        let dados = PETS_DATA[id];
        
        // Segurança caso o pet não exista nos dados
        if (!dados) return sock.sendMessage(from, { text: "🐛 Erro: Pet desconhecido." });

        return sock.sendMessage(from, { text: `🐾 *SEU COMPANHEIRO*\n\n🐶 *${dados.nome}*\n✨ Bônus: ${dados.desc}\n\n_Ele te ajuda em todas as batalhas!_` });
    }

    // ⚔️ --- EQUIPAR ---
    if (command === 'equipar') {
        let arma = args.join("_").toLowerCase();
        
        if (!arma) {
            return sock.sendMessage(from, { text: "⚔️ *USO DO EQUIPAR*\nUse: `.equipar nome_do_item`\nExemplo: `.equipar espada de ferro`\n\n_(Veja as armas que você possui no `.inv` aba Equipamentos)_" });
        }

        let idEquip = Object.keys(p.materiais || {}).find(k => k === arma || k.replace(/_/g, " ") === args.join(" ").toLowerCase());
        
        if (!idEquip || p.materiais[idEquip] <= 0) {
            return sock.sendMessage(from, { text: `❌ Você não possui o equipamento "${args.join(" ")}" na mochila.` });
        }

        let equipData = null;
        if (RECEITAS && RECEITAS[idEquip] && RECEITAS[idEquip].atk !== undefined) equipData = RECEITAS[idEquip];
        else if (LOOT_ITEMS && LOOT_ITEMS[idEquip] && LOOT_ITEMS[idEquip].atk !== undefined) equipData = LOOT_ITEMS[idEquip];

        if (!equipData) {
            return sock.sendMessage(from, { text: "❌ Esse item não é um equipamento válido." });
        }

        let classData = CLASSES[p.classe || 'campones'];
        let baseClass = classData ? (classData.base || p.classe) : 'campones';

        // Validação de restrição de classe
        if (equipData.classe && equipData.classe !== p.classe && equipData.classe !== baseClass) {
            return sock.sendMessage(from, { text: `❌ Esse equipamento é restrito para a classe *${equipData.classe.toUpperCase()}*.` });
        }

        // Validação Físico/Mágico (para Receitas)
        if (equipData.tipo && equipData.tipo !== 'chave' && equipData.tipo !== 'material' && equipData.tipo !== 'defesa' && equipData.tipo !== 'hibrido' && equipData.tipo !== 'epica' && equipData.tipo !== 'lendaria' && equipData.tipo !== 'mitica' && equipData.tipo !== 'secreta') {
            if (classData) {
                if (classData.tipo === 'fisico' && equipData.tipo === 'magico') {
                    return sock.sendMessage(from, { text: "❌ Sua classe (Física) não pode equipar armas mágicas!" });
                }
                if (classData.tipo === 'magico' && equipData.tipo === 'fisico') {
                    return sock.sendMessage(from, { text: "❌ Sua classe (Mágica) não pode equipar armas físicas!" });
                }
            }
        }

        // Tudo certo! Vamos equipar.
        let msg = `⚔️ *ARMAMENTO ALTERADO!*\n`;

        // Se tinha arma, devolve pra mochila
        if (p.equip && p.equip.nome !== 'Mãos Nuas') {
            let oldId = p.equip.id;
            if (oldId) {
                p.materiais[oldId] = (p.materiais[oldId] || 0) + 1;
                msg += `📥 _A arma antiga (${p.equip.nome}) foi guardada na mochila._\n`;
            } else {
                msg += `🗑️ _A arma antiga (${p.equip.nome}) foi perdida, pois era de uma versão antiga do sistema._\n`;
            }
        }

        // Remove a nova da mochila
        p.materiais[idEquip]--;
        if (p.materiais[idEquip] <= 0) delete p.materiais[idEquip];

        // Equipa a nova
        p.equip = {
            id: idEquip,
            nome: equipData.nome,
            atk: equipData.atk || 0,
            def: equipData.def || 0,
            hp: equipData.hp || (equipData.def ? equipData.def * 2 : 0)
        };

        msg += `\n🗡️ Você agora empunha: *${equipData.nome}*!`;
        fs.writeJsonSync(playersPath, db);
        
        return sock.sendMessage(from, { text: msg });
    }

    // 💪 --- UPAR (Distribuir Pontos) ---
    if (command === 'upar') {
        if (args.length === 0) return sock.sendMessage(from, { text: `✨ *PONTOS DISPONÍVEIS: ${p.pontos || 0}*\n\n👉 Use: .upar [str/int/dex/vit] [qtd]\nEx: .upar str 5` });
        let attr = args[0]?.toLowerCase();
        let qtd = args[1] === undefined ? NaN : Number(args[1]);
        
        const validos = ['str','int','dex','vit','for'];
        if (!validos.includes(attr) || !Number.isSafeInteger(qtd) || qtd <= 0) {
            return sock.sendMessage(from, {text:`✨ *PONTOS DISPONÍVEIS: ${p.pontos || 0}*\n\n👉 Use: .upar [str/int/dex/vit] [qtd]\nEx: .upar str 5`});
        }
        
        if (attr === 'for') attr = 'str'; // Alias para força
        if ((p.pontos || 0) < qtd) return sock.sendMessage(from, {text:`❌ Sem pontos suficientes. Você tem ${p.pontos || 0}.`});
        
        p[attr] = (p[attr] || 0) + qtd;
        p.pontos -= qtd;
        
        // Recalcula Status pra atualizar HP/MP Max na hora
        let s = calcularStatus(p, climaGlobal);
        p.hp = s.maxHp; 
        p.mp = s.maxMp;

        fs.writeJsonSync(playersPath, db);
        await sock.sendMessage(from, {text:`💪 *TREINO PESADO!* +${qtd} em ${attr.toUpperCase()}`});
        return true;
    }
    

	// 🏋️ --- TREINAR & APRENDER (SISTEMA FINAL) ---
    if (command === 'treinar' || command === 'aprender') {
        if (!args[0]) {
            return sock.sendMessage(from, { text: `🏋️ *CAMPO DE TREINAMENTO*\n\n💪 *.treinar xp* (500g)\n   _Ganha 250 XP (Treino físico)_\n\n🧠 *.treinar ponto [qtd]* (1000g inicial + 500g por compra)\n   _Ganha Pontos de Status (Ex: .treinar ponto 2)_` });
        }

        // Treino de XP
        if (args[0] === 'xp') {
            let qtd = args[1] === undefined ? 1 : Number(args[1]);
            if (!Number.isSafeInteger(qtd) || qtd <= 0) return sock.sendMessage(from, { text: "❌ Informe uma quantidade inteira maior que zero." });
            if (!Number.isSafeInteger(500 * qtd) || !Number.isSafeInteger(250 * qtd)) return sock.sendMessage(from, { text: "❌ Quantidade acima do limite seguro." });
            let custoTotal = 500 * qtd;
            let xpGanha = 250 * qtd;

            if (p.moedas < custoTotal) return sock.sendMessage(from, {text:`❌ Falta Ouro!\n\nTreinar ${qtd}x custa *${custoTotal}g*.\n(Seu ouro: ${p.moedas})`});
            
            p.moedas -= custoTotal;
            p.xp += xpGanha;
            
            // Verifica Level Up rápido
            let upou = 0;
            let nivelMaximo = 50 + ((p.rebirth || 0) * 100);
            while (p.xp >= p.nivel * 500 && p.nivel < nivelMaximo) {
                 p.xp -= p.nivel * 500;
                 p.nivel++; 
                 p.pontos += 5;
                 upou++;
            }
            if (upou > 0) {
                 let s = calcularStatus(p, climaGlobal);
                 p.hp = s.maxHp; p.mp = s.maxMp;
            }
            fs.writeJsonSync(playersPath, db);
            let msg = `💪 Você suou a camisa! +${xpGanha} XP. (Pagou ${custoTotal}g)`;
            if (upou > 0) msg += `\n🎉 LEVEL UP! Você subiu ${upou} nível(is)! (Nvl ${p.nivel})`;
            return sock.sendMessage(from, {text: msg});
        }

        // Treino de Status (Balanceado com Progressão Aritmética)
        if (args[0] === 'ponto') {
            let qtd = args[1] === undefined ? 1 : Number(args[1]);
            if (!Number.isSafeInteger(qtd) || qtd <= 0) return sock.sendMessage(from, { text: "❌ Informe uma quantidade inteira maior que zero." });

            // Inicializa pontos comprados caso não exista
            let comprados = p.pontos_comprados || 0;
            
            // Fórmula da Progressão Aritmética para o Custo
            // Custo base de 1 ponto = 1000
            // A cada ponto comprado, o preço sobe em +500
            // Soma da PA = n * (a1 + an) / 2
            let a1 = 1000 + (comprados * 500);
            let an = 1000 + ((comprados + qtd - 1) * 500);
            let custoTotal = (qtd * (a1 + an)) / 2;

            if (!Number.isSafeInteger(a1) || !Number.isSafeInteger(an) || !Number.isSafeInteger(custoTotal)) return sock.sendMessage(from, { text: "❌ Quantidade acima do limite seguro." });

            if (p.moedas < custoTotal) {
                return sock.sendMessage(from, {text:`❌ Falta Ouro!\n\nComprar ${qtd} ponto(s) custará *${custoTotal}g*.\n(Seu ouro: ${p.moedas})\n\n💡 _Dica: O preço aumenta a cada ponto comprado!_`});
            }

            p.moedas -= custoTotal;
            p.pontos += qtd;
            p.pontos_comprados = comprados + qtd; // Salva o novo total
            
            fs.writeJsonSync(playersPath, db);
            return sock.sendMessage(from, {text:`🧠 Sua mente expandiu!\n\nVocê pagou *${custoTotal}g* por *+${qtd} Ponto(s)* Livre(s).\nVocê agora tem ${p.pontos} pontos para distribuir!`});
        }

        // 📚 MESTRE DE SKILLS FOI SUBSTITUÍDO PELO COMANDO .SKILLS
        if (args[0] === 'skill' || args[0] === 'skills') {
            return sock.sendMessage(from, { text: "📚 O treinamento de habilidades mudou!\nAgora as habilidades são desbloqueadas automaticamente quando você atinge o Nível necessário.\n\n👉 Use o comando *.skills* ou *.grimorio* para ver suas magias disponíveis." });
        }
    }

    // 📚 --- COMANDO DE SKILLS (GRIMÓRIO) ---
    if (command === 'skills' || command === 'grimorio' || command === 'magias' || command === 'skill') {
        const { SKILL_TREE, SKILLS, CLASS_SKILLS } = require('../dados/constantes');
        let classe = (p.classe || 'campones').toLowerCase();
        let arvore = SKILL_TREE[classe];

        if (!arvore) return sock.sendMessage(from, { text: "❌ Sua classe não possui um grimório de habilidades." });

        let texto = `📚 *GRIMÓRIO: ${classe.toUpperCase()}*\n🛡️ Seu Nível: ${p.nivel}\n\n_As habilidades são desbloqueadas automaticamente ao atingir o nível necessário!_\n\n`;

        arvore.forEach(s => {
            let nomeBonito = SKILLS[s.nome] ? SKILLS[s.nome].nome : s.nome;
            let temNivel = p.nivel >= s.nivel;
            let icone = temNivel ? "🔓" : "🔒";
            let descricao = SKILLS[s.nome] ? SKILLS[s.nome].desc : "";
            let atalho = nomeBonito.replace(/[^a-zA-ZáéíóúãõçÁÉÍÓÚÃÕÇ ]/g, '').trim().split(' ')[0].toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            
            texto += `${icone} *${nomeBonito}* [Atalho: ${atalho}] (Lvl ${s.nivel})\n   📖 ${descricao}\n\n`;
        });
        
        texto += `👉 *Como usar:* Em batalha digite \`.skill [atalho]\``;
        return sock.sendMessage(from, { text: texto });
    }

    
    // 🔄 --- REBIRTH (RENASCIMENTO) ---
    if (command === 'rebirth' || command === 'renascer') {
        // Títulos por Rebirth
        const TITULOS_REBIRTH = {
            0: "Viajante",
            1: "Lendário",
            2: "Semideus",
            3: "Deus",
            4: "Deus Supremo",
            5: "Entidade Cósmica"
        };

        // Bônus escalonado: quanto maior o rebirth, mais status ganha
        const BONUS_POR_REBIRTH = {
            0: 10,  // Rebirth 0→1: +10 cada stat
            1: 15,  // Rebirth 1→2: +15 cada stat
            2: 20,  // Rebirth 2→3: +20 cada stat
            3: 25,  // Rebirth 3→4: +25 cada stat
            4: 30   // Rebirth 4→5: +30 cada stat
        };

        let rebirthAtual = p.rebirth || 0;

        // Regras de Requisito
        let reqNivel = 50;
        if (rebirthAtual >= 1) reqNivel = 150;
        if (rebirthAtual >= 2) reqNivel = 200;

        // Custo escalonado
        let custoOuro = 100000 + (rebirthAtual * 50000);

        let bonusStats = BONUS_POR_REBIRTH[rebirthAtual] || 30;
        let novoTitulo = TITULOS_REBIRTH[rebirthAtual + 1] || "???";
        let nivelMaxNovo = 50 + ((rebirthAtual + 1) * 100);

        // Descobrir quais classes vão liberar se for classe base
        let classesDesbloqueadas = Object.keys(CLASSES).filter(key => CLASSES[key].base === p.classe && CLASSES[key].req_rebirth <= (rebirthAtual + 1));
        let textoClasse = "";
        if (classesDesbloqueadas.length > 0) {
            textoClasse = `\n🔓 *Novas Classes Despertas no menu .classe:*\n` + classesDesbloqueadas.map(c => `   ✨ ${c.toUpperCase()} - ${CLASSES[c].desc}`).join('\n');
        }

        // MODO PREVIEW: Se não passou "confirmar", mostra o que vai acontecer
        if (!args[0] || args[0].toLowerCase() !== 'confirmar') {
            let podeRenascer = (p.nivel >= reqNivel && p.moedas >= custoOuro);
            let statusMsg = podeRenascer ? "✅ Você pode renascer!" : "🔒 Requisitos não atingidos.";

            return sock.sendMessage(from, { text: 
`🔄 *RITUAL DE RENASCIMENTO*

📊 *SEU STATUS ATUAL:*
🔁 Rebirth: ${rebirthAtual}
📈 Nível: ${p.nivel}/${reqNivel}
💰 Ouro: ${p.moedas}/${custoOuro}

🎁 *O QUE VOCÊ GANHA:*
💪 +${bonusStats} STR, INT, DEX, VIT (permanente)
🌟 Passivas Globais: +${(rebirthAtual + 1) * 20}% XP e +${(rebirthAtual + 1) * 10}% Ouro
🏷️ Título: *${novoTitulo}*
📈 Nível Máximo: ${nivelMaxNovo}
🧠 Custo do Treinar Ponto reseta!${textoClasse}

⚠️ *O QUE ACONTECE:*
📉 Nível volta pra 1
🗺️ Local volta pra Floresta
📜 Missão ativa é cancelada
💰 Perde ${custoOuro} de Ouro

${statusMsg}

${podeRenascer ? "👉 Digite *.rebirth confirmar* pra executar!" : ""}` });
        }

        // EXECUÇÃO DO REBIRTH
        if (p.nivel < reqNivel) {
            return sock.sendMessage(from, { text: `🚫 Você precisa estar no Nível ${reqNivel} para renascer.\nNível atual: ${p.nivel}` });
        }

        if (p.moedas < custoOuro) { 
            return sock.sendMessage(from, { text: `🚫 O ritual custa ${custoOuro} de Ouro.\nSeu ouro: ${p.moedas}` });
        }

        // Executa o Rebirth
        p.rebirth = rebirthAtual + 1;
        p.nivel = 1;
        p.xp = 0;
        p.str = 5 + bonusStats;
        p.int = 5 + bonusStats;
        p.dex = 5 + bonusStats;
        p.vit = 5 + bonusStats;
        p.pontos = 5;
        p.moedas -= custoOuro;
        
        // Reseta local para floresta
        p.local = 'floresta';

        // Reseta missão ativa (não faz sentido manter missão do abismo na floresta)
        p.missao = null;

        // Reseta pontos comprados (incentivo gigante pro rebirth!)
        p.pontos_comprados = 0;

        // IMPORTANTE: Reseta HP/MP para os valores do Nível 1
        let s = calcularStatus(p, climaGlobal);
        p.hp = s.maxHp;
        p.mp = s.maxMp;

        fs.writeJsonSync(playersPath, db);
        
        return sock.sendMessage(from, { text: 
`✨🌀 *RENASCIMENTO CONCLUÍDO!* 🌀✨

🔁 Rebirth: *${p.rebirth}*
🏷️ Novo Título: *${novoTitulo}*
💪 +${bonusStats} em todos os atributos!
📈 Nível Máximo: ${nivelMaxNovo}
🧠 Custo do Treinar Ponto resetado!

_Sua jornada recomeça... mas agora você é mais forte._` });
    }
    
    return false;
}

module.exports = { comandosPersonagem };
