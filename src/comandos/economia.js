// 📂 src/comandos/economia.js
const fs = require('fs-extra');
const { ITENS, POCOES, PETS_DATA, PRECOS } = require('../dados/constantes'); 

async function comandosEconomia(sock, from, message, db, user, command, args, playersPath) {
    let p = db[user];
    
    // 🏪 --- LOJA GERAL E ANIMAIS ---
    if (command === 'loja') {
        if (!args[0]) {
            let menu = `🏪 *LOJA DO MERCADOR*\n\n`;
            menu += `🥚 *.loja comum* (1000g) - _Ovo: Lobo ou Slime_\n`;
            menu += `🌟 *.loja raro* (5000g) - _Ovo: Golem ou Fênix_\n\n`;
            menu += `🧪 *POÇÕES E ELIXIRES*\n`;
            
            for (let k in POCOES) {
                if (POCOES[k].custo && !POCOES[k].req) {
                    menu += `🔹 *.loja ${k}* (${POCOES[k].custo}g)\n   _${POCOES[k].nome} - ${POCOES[k].desc}_\n\n`;
                }
            }
            menu += `👉 Ex: *.loja pocao_forca*`;
            return sock.sendMessage(from, { text: menu });
        }

        if (!p) return sock.sendMessage(from, { text: "❌ Crie sua conta com .classe antes de comprar." });
        if (p.combate) {
            return sock.sendMessage(from, { text: "❌ Você não pode acessar a loja enquanto está em combate! Termine a luta ou fuja primeiro." });
        }

        let tipo = args[0].toLowerCase();
        let qtd = args[1] === undefined ? 1 : Number(args[1]);
        if (!Number.isSafeInteger(qtd) || qtd < 1) return sock.sendMessage(from, { text: "❌ Informe uma quantidade inteira maior que zero." });
        if (POCOES[tipo]?.custo && qtd > Math.floor(Number.MAX_SAFE_INTEGER / POCOES[tipo].custo)) return sock.sendMessage(from, { text: "❌ Quantidade acima do limite seguro." });
        
        // --- COMPRA DE POÇÕES ---
        if (POCOES[tipo] && POCOES[tipo].custo && !POCOES[tipo].req) {
            let pocao = POCOES[tipo];
            let custoTotal = pocao.custo * qtd;
            
            if (db[user].moedas < custoTotal) return sock.sendMessage(from, { text: `❌ Você precisa de ${custoTotal} Ouro para comprar ${qtd}x ${pocao.nome}.` });
            
            db[user].moedas -= custoTotal;
            if (!db[user].materiais) db[user].materiais = {};
            db[user].materiais[tipo] = (db[user].materiais[tipo] || 0) + qtd;
            
            fs.writeJsonSync(playersPath, db);
            return sock.sendMessage(from, { text: `🎉 Você comprou ${qtd}x *${pocao.nome}* por ${custoTotal}g!\n👉 Guardada na mochila. Use com \`.usar ${tipo}\`.` });
        }
        
        // --- COMPRA DE POÇÃO XP (Legado - Redirecionamento) ---
        if (tipo === 'xp') {
            return sock.sendMessage(from, { text: `⚠️ Use o comando certo agora: *.loja pocao_xp*` });
        }

        let ovoKey = tipo === 'comum' ? 'ovo_comum' : (tipo === 'raro' ? 'ovo_raro' : null);
        
        if (!ovoKey) return sock.sendMessage(from, { text: "❌ Item inválido. Veja o menu em .loja" });

        let ovo = PETS_DATA[ovoKey];
        if (db[user].moedas < ovo.custo) return sock.sendMessage(from, { text: `❌ Você precisa de ${ovo.custo} Ouro.` });

        // Compra e Sorteio
        db[user].moedas -= ovo.custo;
        
        // Roleta simples
        let chaves = Object.keys(ovo.chance);
        let sorteado = chaves[Math.floor(Math.random() * chaves.length)]; // 50/50 simples pra começar
        let petNovo = PETS_DATA[sorteado];

        db[user].pet = sorteado; // Equipa o pet
        fs.writeJsonSync(playersPath, db);

        return sock.sendMessage(from, { text: `🎉 *PARABÉNS!* O ovo chocou...\n\nVocê ganhou um *${petNovo.nome}*!\n${petNovo.desc}` });
    }
            
    // 🏦 --- BANCO (DEPOSITAR/SACAR) ---
    if (command === 'banco' || command === 'depositar' || command === 'sacar') {
        if (!p) return sock.sendMessage(from, { text: "❌ Crie sua conta com .classe primeiro." });
        if (!db[user].banco) db[user].banco = 0; // Cria a conta se não existir

        let acao = command;
        let valor = args[0] === undefined ? NaN : Number(args[0]);

        // Menu do Banco
        if (acao === 'banco' || args[0] === undefined) {
            return sock.sendMessage(from, { text: `🏦 *BANCO CENTRAL*\n\n💰 Carteira: ${db[user].moedas}g\n🔐 Cofre: ${db[user].banco}g\n\n👉 .depositar [valor]\n👉 .sacar [valor]` });
        }

        if (!Number.isSafeInteger(valor) || valor <= 0) return sock.sendMessage(from, { text: "❌ Informe um valor inteiro maior que zero." });

        if (acao === 'depositar') {
            if (db[user].moedas < valor) return sock.sendMessage(from, { text: "❌ Ouro insuficiente na mão." });
            db[user].moedas -= valor;
            db[user].banco += valor;
            fs.writeJsonSync(playersPath, db);
            return sock.sendMessage(from, { text: `✅ Depositou ${valor}g no cofre.` });
        }

        if (acao === 'sacar') {
            if (db[user].banco < valor) return sock.sendMessage(from, { text: "❌ Ouro insuficiente no cofre." });
            db[user].banco -= valor;
            db[user].moedas += valor;
            fs.writeJsonSync(playersPath, db);
            return sock.sendMessage(from, { text: `✅ Sacou ${valor}g para a carteira.` });
        }
    }
            
    // 💸 --- PIX V2 (INTELIGENTE) ---
    if (command === 'pix' || command === 'doar') {
        if (!db[user]) return sock.sendMessage(from, { text: "❌ Crie conta primeiro." });
        
        // 1. Tenta pegar quem foi marcado (@)
        let mencao = message.message.extendedTextMessage?.contextInfo?.mentionedJid;
        // 2. Tenta pegar quem foi respondido (quote)
        let respondido = message.message.extendedTextMessage?.contextInfo?.participant;
        
        let destinatario = (mencao && mencao[0]) ? mencao[0] : respondido;
        let valor = args[0] === undefined ? NaN : Number(args[0]);

        if (!destinatario || !Number.isSafeInteger(valor) || valor <= 0) {
            return sock.sendMessage(from, { text: "💸 *SISTEMA PIX*\n\nUse de dois jeitos:\n1️⃣ .pix 100 @amigo\n2️⃣ Responda msg dele com .pix 100" });
        }

        if (destinatario === user) return sock.sendMessage(from, { text: "❌ Não pode mandar pra si mesmo." });
        if (!db[destinatario]) return sock.sendMessage(from, { text: "❌ Essa pessoa não tem conta no RPG." });
        if (db[user].moedas < valor) return sock.sendMessage(from, { text: "❌ Saldo insuficiente." });

        // Transação
        db[user].moedas -= valor;
        db[destinatario].moedas += valor;
        
        fs.writeJsonSync(playersPath, db);
        
        // Pega o nome de quem recebeu pra ficar bonito
        let nomeDest = db[destinatario].nome || "Desconhecido";
        return sock.sendMessage(from, { text: `✅ *PIX REALIZADO!*\n💸 Enviou ${valor}g para ${nomeDest}.` });
    }

    // 🎰 --- CASSINO ROYALE V3.5 (COMPLETO) ---
    if (command === 'apostar' || command === 'cassino') {
        // MENU DO CASSINO
        if (!args[0]) {
            let menu = `🎰 *CASSINO ROYALE*\n\n`;
            menu += `🪙 *CARA OU COROA* (x2)\n`;
            menu += `👉 .apostar moeda [valor] [cara/coroa]\n\n`;

            menu += `🎲 *DADOS DA SORTE* (x2)\n`;
            menu += `👉 .apostar dados [valor] [alto/baixo]\n`;
            menu += `_Baixo (2-6) | Alto (8-12) | 7 a Casa ganha._\n\n`;

            menu += `🏇 *CORRIDA MONSTRO* (x3)\n`;
            menu += `👉 .apostar corrida [valor] [1/2/3]\n`;
            menu += `_Escolha seu corredor. Risco alto, lucro alto!_`;

            return sock.sendMessage(from, { text: menu });
        }

        let jogo = args[0].toLowerCase();
        if (!p) return sock.sendMessage(from, { text: "❌ Crie sua conta com .classe antes de apostar." });
        if (!['moeda', 'dados', 'corrida'].includes(jogo)) return sock.sendMessage(from, { text: "❌ Jogo inválido. Escolha moeda, dados ou corrida. Use .apostar para ver as regras." });
        let valor = args[1] === undefined ? NaN : Number(args[1]);

        // 🚫 VALIDAÇÕES GERAIS
        if (!Number.isSafeInteger(valor) || valor < 50) return sock.sendMessage(from, { text: "⚠️ Informe uma aposta inteira. A aposta mínima é 50 Ouro." });
        if (db[user].moedas < valor) return sock.sendMessage(from, { text: `❌ Você só tem ${db[user].moedas}g.` });

        // 🪙 JOGO 1: MOEDA
        if (jogo === 'moeda') {
            let escolha = args[2]?.toLowerCase();
            if (!['cara', 'coroa'].includes(escolha)) return sock.sendMessage(from, { text: "⚠️ Escolha: cara ou coroa." });

            db[user].moedas -= valor; // Tira o dinheiro
            let resultado = Math.random() < 0.5 ? 'cara' : 'coroa';
            
            if (escolha === resultado) {
                let premio = valor * 2;
                db[user].moedas += premio;
                fs.writeJsonSync(playersPath, db);
                return sock.sendMessage(from, { text: `🪙 Deu *${resultado.toUpperCase()}*! Ganhou ${premio}g! 🎉` });
            } else {
                fs.writeJsonSync(playersPath, db);
                return sock.sendMessage(from, { text: `🪙 Deu *${resultado.toUpperCase()}*... Você perdeu.` });
            }
        }

        // 🎲 JOGO 2: DADOS COM SUSPENSE (V3.6)
        if (jogo === 'dados') {
            let escolha = args[2]?.toLowerCase();
            if (!['alto', 'baixo'].includes(escolha)) return sock.sendMessage(from, { text: "⚠️ Escolha: alto (8-12) ou baixo (2-6)." });

            // Cobra a aposta antes pra garantir
            db[user].moedas -= valor;
            fs.writeJsonSync(playersPath, db);

            // 1. ROLA O PRIMEIRO DADO
            let d1 = Math.floor(Math.random() * 6) + 1;

            // Manda a tensão...
            await sock.sendMessage(from, { text: `🎲 *A SORTE FOI LANÇADA...*\n\n1º Dado: 🟥 *[ ${d1} ]*\n\n_O segundo dado está girando no tabuleiro..._ 😰` });

            // 2. PAUSA DRAMÁTICA DE 2 SEGUNDOS
            await new Promise(r => setTimeout(r, 2500));

            // 3. ROLA O SEGUNDO DADO E CALCULA
            let d2 = Math.floor(Math.random() * 6) + 1;
            let soma = d1 + d2;
            let resultado = "";

            if (soma === 7) resultado = "7 (CASA)";
            else if (soma < 7) resultado = "baixo";
            else resultado = "alto";

            // 4. MANDA O RESULTADO FINAL
            let msg = `🎲 *RESULTADO FINAL*\n\n`;
            msg += `1º Dado: 🟥 *[ ${d1} ]*\n`;
            msg += `2º Dado: ⬜ *[ ${d2} ]*\n`;
            msg += `📊 SOMA: *${soma}*\n\n`;

            if (escolha === resultado) {
                let premio = valor * 2;
                db[user].moedas += premio;
                msg += `🎉 *VITÓRIA!* Deu ${resultado.toUpperCase()}!\n💰 Você ganhou ${premio}g!`;
            } else if (soma === 7) {
                msg += `💸 *7 DA SORTE (DA CASA)*. O Goblin riu da sua cara.`;
            } else {
                msg += `❌ Deu ${resultado.toUpperCase()}. Você perdeu tudo.`;
            }
            
            // Salva o resultado final (ganho ou perda já computado)
            fs.writeJsonSync(playersPath, db);
            return sock.sendMessage(from, { text: msg });
        }

        // 🏇 JOGO 3: CORRIDA (1 vs 1 vs 1)
        if (jogo === 'corrida') {
            let escolha = args[2] === undefined ? NaN : Number(args[2]);
            if (![1, 2, 3].includes(escolha)) return sock.sendMessage(from, { text: "⚠️ Escolha o corredor: 1, 2 ou 3." });
            if (!Number.isSafeInteger(valor * 3)) return sock.sendMessage(from, { text: "❌ Aposta acima do limite seguro." });

            db[user].moedas -= valor;
            
            // Simulação da Corrida
            let vencedor = Math.floor(Math.random() * 3) + 1; // 1, 2 ou 3
            let monstros = ['🐺 Lobo Veloz', '🦎 Lagarto Turbo', '🐇 Coelho Doido']; // Nomes de sabor
            
            let msg = `🏇 *A LARGADA FOI DADA!*\n`;
            msg += `1️⃣ ${monstros[0]}\n2️⃣ ${monstros[1]}\n3️⃣ ${monstros[2]}\n\n`;
            msg += `💨 E O VENCEDOR É... *CORREDOR ${vencedor}!*\n`;

            if (escolha === vencedor) {
                let premio = valor * 3;
                db[user].moedas += premio;
                msg += `🏆 *JACKPOT!* Você triplicou sua aposta: +${premio}g!`;
            } else {
                msg += `💩 Você apostou no ${escolha} e ele comeu poeira.`;
            }

            fs.writeJsonSync(playersPath, db);
            return sock.sendMessage(from, { text: msg });
        }
    }
        
    // 💰 --- VENDER ITENS ---
    if (command === 'vender') {
        if (!args[0]) return sock.sendMessage(from, { text: "💰 Use: .vender [nome_item] [qtd]\nEx: .vender gosma 10\nEx: .vender tudo" });
        if (!p) return sock.sendMessage(from, { text: "❌ Crie sua conta com .classe antes de vender." });
        
        let item = args[0].toLowerCase();
        let qtd = args[1] === undefined ? 1 : Number(args[1]);
        if (!Number.isSafeInteger(qtd) || qtd < 1) return sock.sendMessage(from, { text: "❌ Informe uma quantidade inteira maior que zero." });
        let mat = db[user].materiais || {};

        // Vender Tudo (Lixo)
        if (item === 'tudo') {
            let lucro = 0;
            let relatorio = "";
            for (let i in mat) {
                if (PRECOS[i]) {
                    let q = Number.isSafeInteger(mat[i]) && mat[i] > 0 ? mat[i] : 0;
                    if (!q) continue;
                    lucro += q * PRECOS[i];
                    relatorio += `${q}x ${i}, `;
                    delete mat[i];
                }
            }
            if (lucro === 0) return sock.sendMessage(from, { text: "❌ Nada de valor para vender." });
            db[user].moedas += lucro;
            fs.writeJsonSync(playersPath, db);
            return sock.sendMessage(from, { text: `💰 *VENDA TOTAL*\nVocê vendeu: ${relatorio}\nLucro: +${lucro} Ouro` });
        }

        // Venda Normal
        if (!PRECOS[item]) return sock.sendMessage(from, { text: "❌ O mercador não compra este item." });
        if (!mat[item] || mat[item] < qtd) return sock.sendMessage(from, { text: "❌ Você não tem essa quantidade." });

        let valor = PRECOS[item] * qtd;
        if (!Number.isSafeInteger(valor)) return sock.sendMessage(from, { text: "❌ Quantidade acima do limite seguro." });
        mat[item] -= qtd;
        if (mat[item] <= 0) delete mat[item];
        
        db[user].moedas += valor;
        fs.writeJsonSync(playersPath, db);
        await sock.sendMessage(from, { text: `🤝 Vendido ${qtd}x ${item} por ${valor} Ouro.` });
        return true;
    }

    return false; // Retorna false se não for comando de economia
}

module.exports = { comandosEconomia };
