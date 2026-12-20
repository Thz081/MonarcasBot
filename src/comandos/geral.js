// 📂 src/comandos/geral.js
const { CLASSES, SPRITES, GIFTS } = require('../dados/constantes');
const { calcularStatus, gerarPerfilImagem } = require('../engine/sistemas');
const fs = require('fs-extra');
const path = require('path');
const playersPath = path.resolve(__dirname, '../dados/players.json');

async function comandosGerais(sock, from, message, db, user, command, args, climaGlobal) {

    // 🏓 PING
    if (command === 'ping') {
        return await sock.sendMessage(from, { text: "🏓 Pong! O Bot está online e voando!" });
    }

    // 💦 CUM
    if (command === 'cum' || command === 'gozar') {
        return await sock.sendMessage(from, { text: "gozei em quem mandou .cum ou .gozar" });
    }

    // 🤗 ABRAÇAR PITÓ (EVENTO / EASTER EGG)
    if (command === 'abraçar' && args.join(' ').toLowerCase() === 'pitó') {
        if (!db["_VARS_"]) db["_VARS_"] = {};
        db["_VARS_"][from] = true; // O abraço fica pendente no grupo todo

        const fs = require('fs-extra');
        const path = require('path');
        const playersPath = path.resolve(__dirname, '../dados/players.json');
        fs.writeJsonSync(playersPath, db);

        return await sock.sendMessage(from, { text: "🥺 O bot quer um abraço quentinho me desculpa pelo ultimo eu buguei, aceita?\n\n(mande *.aceitar* para dar o abraço)" });
    }

    if (command === 'aceitar') {
        // Se não tiver abraço pendente no grupo, apenas ignora para não floodar
        if (!db["_VARS_"] || !db["_VARS_"][from]) {
            return false;
        }

        if (!db[user]) return await sock.sendMessage(from, { text: "Você precisa de uma conta para me abraçar! Use .classe" });

        db["_VARS_"][from] = false; // Consome o abraço (quem pegou, pegou!)
        let xpGanha = 10000;
        db[user].xp += xpGanha;

        // Lógica de subir de nível automaticamente
        let upou = 0;
        let xpNecessaria = db[user].nivel * 500;
        while (db[user].xp >= xpNecessaria) {
            db[user].xp -= xpNecessaria;
            db[user].nivel += 1;
            db[user].pontos += 5;
            upou++;
            xpNecessaria = db[user].nivel * 500;
        }

        const fs = require('fs-extra');
        const path = require('path');
        const playersPath = path.resolve(__dirname, '../dados/players.json');
        fs.writeJsonSync(playersPath, db);

        let msg = `Obrigado por me abraçar, ${db[user].nome}! ❤️\n\n✨ *Você ganhou ${xpGanha} de XP!*`;
        if (upou > 0) msg += `\n🎉 Você subiu ${upou} nível(is)! Agora você está no Nível ${db[user].nivel}.`;

        return await sock.sendMessage(from, { text: msg });
    }

    // 📜 MENU V8.5 (SEU MENU COMPLETO)
    if (command === 'menu') {
        let menu = `⚔️ *MONARCAS BOT* ⚔️\n\n`;

        menu += `🖼️ *FIGURINHAS & MÍDIA*\n`;
        menu += `├ .fig - Criar figurinha (imagem/vídeo)\n`;
        menu += `├ .toimg - Figurinha → imagem 🖼️\n`;
        menu += `├ .tovid - Figurinha → vídeo/GIF 🎬\n`;
        menu += `├ .blur - Desfocar imagem\n`;
        menu += `├ .cinza - Preto e branco\n`;
        menu += `├ .inverter - Inverter cores\n`;
        menu += `├ .espelhar - Espelhar imagem\n`;
        menu += `└ .girar [graus] - Girar imagem\n\n`;

        menu += `🎵 *EFEITOS DE ÁUDIO*\n`;
        menu += `├ .grave - Voz grossa\n`;
        menu += `├ .agudo - Voz fina\n`;
        menu += `├ .rapido - Áudio 2x\n`;
        menu += `├ .lento - Áudio 0.5x\n`;
        menu += `├ .bass - Bass boost 🔊\n`;
        menu += `├ .eco - Efeito eco\n`;
        menu += `├ .reverse - Áudio invertido\n`;
        menu += `├ .chipmunk - Voz de esquilo 🐿️\n`;
        menu += `└ .demonio - Voz demoníaca 😈\n\n`;

        menu += `🛠️ *UTILIDADES*\n`;
        menu += `├ .dado / .d20 - Rolar dado\n`;
        menu += `├ .sorteio [n] - Sortear número\n`;
        menu += `├ .moeda - Cara ou coroa 🪙\n`;
        menu += `└ .escolher [a, b, c] - Escolher opção\n\n`;

        menu += `👹 *EVENTO GLOBAL*\n`;
        menu += `└ .raid - Atacar World Boss\n\n`;

        menu += `📖 *GUIA & AJUDA*\n`;
        menu += `└ .ajuda / .help - Central de guias\n\n`;

        menu += `👤 *PERSONAGEM*\n`;
        menu += `├ .perfil - Status & XP\n`;
        menu += `├ .skill - Habilidades\n`;
        menu += `├ .pet - Ver Companheiro\n`;
        menu += `├ .inv - Mochila\n`;
        menu += `├ .classe - Classes\n`;
        menu += `├ .upar [attr] [qtd] - Distribuir pontos\n`;
        menu += `├ .treinar - Treinar Atributos\n`;
        menu += `└ .setnick [nome] - Mudar nome\n\n`;

        menu += `🗺️ *AVENTURA & PVE*\n`;
        menu += `├ .explorar - Batalha (Mundo Aberto)\n`;
        menu += `├ .dungeon - Masmorras 🏰 \n`;
        menu += `├ .torre - Torre Infinita 🗼\n`;
        menu += `├ .quests - Missões & História\n`;
        menu += `├ .clima - Ver Tempo 🌦️\n`;
        menu += `├ .viajar - Mudar de Região\n`;
        menu += `└ .abrir [caixa] - Gacha 📦\n\n`;

        menu += `🛡️ *COMPETIÇÃO & SOCIAL*\n`;
        menu += `├ .guilda - Clãs & Gestão\n`;
        menu += `├ .duelar @user - PvP Apostado\n`;
        menu += `└ .ranking - Top 10 Jogadores\n\n`;

        menu += `⚒️ *TRABALHO & CRAFT*\n`;
        menu += `├ .minerar | .lenhar | .pescar\n`;
        menu += `├ .coletar - Pegar Ervas 🌿 \n`;
        menu += `├ .forjar - Criar Equipamentos\n`;
        menu += `└ .alquimia - Criar Poções 🧪 \n\n`;

        menu += `💰 *FINANÇAS*\n`;
        menu += `├ .loja - Comprar Pets 🥚\n`;
        menu += `├ .vender [item] - Ganhar Ouro\n`;
        menu += `├ .apostar [valor] - Cassino 🎰\n`;
        menu += `├ .pix [valor] @user - Transferir 💸\n`;
        menu += `└ .banco - Guardar Ouro 🏦\n\n`;

        menu += `❤️ *VIDA & CONSUMÍVEIS*\n`;
        menu += `├ .curar - Restaurar Tudo (10g)\n`;
        menu += `├ .usar [item] - Beber Poções/Elixires\n`;
        menu += `└ .gift [codigo] - Resgatar Presente 🎁\n\n`;

        menu += `🔄 .rebirth - Renascer (Ver detalhes)`;


        console.log('--- ENVIANDO MENU PARA:', from, 'USER:', user);
        return await sock.sendMessage(from, { text: menu });
    }

    //// 👤 PERFIL V6 (INTEGRADO COM API VERCEL)
    if (command === 'perfil') {
        let alvoId = user;

        // Verifica se há menção
        let mencao = message?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
        if (mencao) {
            alvoId = mencao;
        } else if (args.length > 0) {
            let busca = args.join(" ").toLowerCase();
            let encontrado = false;
            // Busca pelo nome exato
            for (let jid in db) {
                if (db[jid] && typeof db[jid] === 'object' && db[jid].nome && db[jid].nome.toLowerCase() === busca) {
                    alvoId = jid;
                    encontrado = true;
                    break;
                }
            }
            // Se não achou exato, busca se contem no nome
            if (!encontrado) {
                for (let jid in db) {
                    if (db[jid] && typeof db[jid] === 'object' && db[jid].nome && db[jid].nome.toLowerCase().includes(busca)) {
                        alvoId = jid;
                        encontrado = true;
                        break;
                    }
                }
            }
        }

        if (!db[alvoId]) {
            return sock.sendMessage(from, { text: "❌ O jogador procurado não foi encontrado ou não possui conta." });
        }

        let p = db[alvoId];
        let pfpUrl;

        try {
            pfpUrl = await sock.profilePictureUrl(alvoId, 'image');
        } catch {
            pfpUrl = "https://i.imgur.com/6t05F0x.jpeg";
        }

        if (!p.classe || !p.nome) return sock.sendMessage(from, { text: "❌ A ficha deste personagem está incompleta. Use .classe para conferir sua conta." });
        const xpMaximo = p.nivel * 500;
        const baseURL = "https://monarcas-api-x9yn.vercel.app/api/teste";

        // Remove emojis e caracteres não-ASCII que a API não consegue renderizar
        const sanitizarNome = (str) => str
            .replace(/[\u{1F600}-\u{1F6FF}]/gu, '') // emojis comuns
            .replace(/[\u{2600}-\u{27BF}]/gu, '')   // símbolos/emoticons
            .replace(/[\u{1F900}-\u{1FAFF}]/gu, '') // emojis extras
            .replace(/[^\x00-\x7F]/g, '')           // qualquer não-ASCII restante
            .trim()
            .toUpperCase()
            || 'SEM NOME'; // fallback se o nome fosse só emoji

        const { calcularStatus } = require('../engine/sistemas');
        let statusCalc = calcularStatus(p, null);

        const params = new URLSearchParams({
            nome: sanitizarNome(p.nome),
            classe: p.classe === 'lorde_ossos' ? 'LORDEDOSOSSOS' : p.classe.toUpperCase(),
            nivel: p.nivel,
            xp: p.xp,
            maxxp: xpMaximo,
            hp: p.hp,
            maxhp: statusCalc.maxHp,
            mp: p.mp,
            maxmp: statusCalc.maxMp,
            money: p.moedas,
            str: p.str,
            vit: p.vit,
            dex: p.dex,
            intel: p.int,
            pfp: pfpUrl
        });

        const TITULOS_REBIRTH = {
            0: "Viajante",
            1: "Lendário",
            2: "Semideus",
            3: "Deus",
            4: "Deus Supremo",
            5: "Entidade Cósmica"
        };
        let tituloRebirth = TITULOS_REBIRTH[p.rebirth || 0] || "Entidade Cósmica";

        await sock.sendMessage(from, {
            image: { url: `${baseURL}?${params.toString()}` },
            caption: `👤 *PERFIL DE ${p.nome.toUpperCase()}*\n🏷️ *Título:* ${tituloRebirth}\n✨ *Pontos p/ Upar:* ${p.pontos || 0}\n_(Use .upar para distribuir)_`
        });
        return true;
    }


    //// 🎨 COMANDO DE TESTE VISUAL (PREVIEW)
    if (command === 'testeclasse') {
        // Verifica se digitou a classe. Ex: .testeclasse mago
        if (!args[0]) return sock.sendMessage(from, { text: "❌ Digite o nome da classe! Exemplo: *.testeclasse guerreiro*" });

        const classeTeste = args[0]; // Pega o que você digitou

        // Dados fictícios só para preencher as barras
        const params = new URLSearchParams({
            nome: "TESTE VISUAL",
            classe: classeTeste.toUpperCase(),
            level: "99",
            xp: "500",
            maxxp: "1000",
            hp: "1000",
            maxhp: "1000",
            mp: "200",
            money: "99999",
            str: "99",
            vit: "99",
            dex: "99",
            intel: "99",
            pfp: "https://i.imgur.com/6t05F0x.jpeg" // Usa uma foto genérica pra teste
        });

        const urlPreview = `https://monarcas-api-x9yn.vercel.app/api/teste?${params.toString()}`;

        await sock.sendMessage(from, {
            image: { url: urlPreview },
            caption: `🎨 *PREVIEW DA CLASSE: ${classeTeste.toUpperCase()}*\n\nSe o sprite apareceu, o sistema está 100%!`
        });
        return true;
    }

    //// ⚔️ COMANDO DE TESTE DE BATALHA
    if (command === 'batalhateste') {

        // Dados simulados para o teste
        const params = new URLSearchParams({
            nome: "TH",                // Nome do Jogador
            classe: "NECROMANTE",      // Sua classe (vai puxar necromante.png)
            hp: "240",                 // Vida atual
            maxhp: "240",              // Vida cheia
            monstro: "SLIME",          // O inimigo (vai puxar slime.png)
            hpmonstro: "50",           // Vida do monstro
            maxhpmonstro: "50"         // Vida cheia do monstro
        });

        const urlBatalha = `https://monarcas-api-x9yn.vercel.app/api/batalha?${params.toString()}`;

        await sock.sendMessage(from, {
            image: { url: urlBatalha },
            caption: `⚔️ *COMBATE INICIADO!*`
        });
        return true;
    }

    if (command === 'debug') {
        // Manda o JSON cru do usuário para o chat
        await sock.sendMessage(from, { text: JSON.stringify(db[user], null, 4) });
        return true;
    }

    // 📖 CENTRAL DE AJUDA
    if (command === 'help' || command === 'ajuda') {
        const sub = args[0] ? args[0].toLowerCase() : '';
        
        if (sub === 'drops') {
            const { MOBS } = require('../dados/constantes');
            let txt = `🎒 *GUIA DE DROPS DE MONSTROS*\n\n`;
            for (const id in MOBS) {
                const m = MOBS[id];
                if (m.drop) {
                    txt += `👹 *${id.toUpperCase()}*\n`;
                    txt += `└ Dropa: *${m.drop.item.toUpperCase()}* (${Math.floor(m.drop.chance * 100)}% de chance)\n\n`;
                }
            }
            txt += `💡 *Dica:* Esses materiais são usados no comando *.forjar*!`;
            return sock.sendMessage(from, { text: txt });
        }

        if (sub === 'faq') {
            let txt = `❓ *DÚVIDAS FREQUENTES (FAQ)*\n\n`;
            txt += `*1. Onde eu acho [item]?*\n`;
            txt += `R: Use \`.help drops\` para ver de qual monstro o item cai. Minérios, Ouro bruto e Madeiras você consegue usando \`.minerar\` e \`.lenhar\`.\n\n`;
            
            txt += `*2. Como entra na Dungeon?*\n`;
            txt += `R: Veja os requisitos em \`.dungeon\`. Colete os itens pedidos, vá em \`.forjar\` e crie a Chave correspondente (Ex: Chave Fácil). Depois use \`.dungeon facil\`.\n\n`;

            txt += `*3. Como funcionam as Skills e o Treinamento?*\n`;
            txt += `R: Suas magias são desbloqueadas automaticamente conforme você sobe de Nível! Use \`.skills\` para ver o seu grimório e descobrir as magias da sua classe.\n\n`;

            txt += `*4. O que é Rebirth?*\n`;
            txt += `R: Quando você atinge o level 50, use \`.rebirth\`. Você zera seu level, mas ganha bônus passivo de +20% XP, +10% Ouro e eleva seu teto de nível máximo.\n\n`;

            return sock.sendMessage(from, { text: txt });
        }

        if (sub === 'skills' || sub === 'skill') {
            const { SKILL_TREE, SKILLS, CLASSES, CLASS_SKILLS } = require('../dados/constantes');
            let p = db[user] || {};
            let txt = `📚 *GUIA DE HABILIDADES*\n\n`;
            
            for (const classeKey in CLASSES) {
                let dadosClasse = CLASSES[classeKey];
                // Só mostra classes avançadas se o jogador tiver rebirth suficiente para vê-las
                if (dadosClasse.req_rebirth > 0 && (p.rebirth || 0) < dadosClasse.req_rebirth) {
                    continue;
                }
                
                txt += `🌟 *CLASSE: ${classeKey.toUpperCase()}*\n`;
                
                // Skills da árvore
                let arvore = SKILL_TREE[classeKey] || [];
                for (let sInfo of arvore) {
                    let d = SKILLS[sInfo.nome];
                    if (d) {
                        let poder = d.danoMult ? `Dano: ${d.danoMult}x` : (d.cura ? `Cura: ${d.cura} HP` : 'Efeito');
                        txt += `   └ 🔒 *${d.nome}* (Nvl ${sInfo.nivel}) - ${poder}\n`;
                    }
                }
                txt += `\n`;
            }
            return sock.sendMessage(from, { text: txt });
        }

        if (sub === 'chests' || sub === 'baus') {
            const { LOOT_ITEMS, CLASSES } = require('../dados/constantes');
            let p = db[user] || {};
            let classData = CLASSES[p.classe || 'campones'];
            let baseClass = classData ? (classData.base || p.classe) : 'campones';

            let txt = `📦 *GUIA DE BAÚS E LOOTS*\n\n`;
            txt += `_Mostrando loots disponíveis para a classe: *${(p.classe || 'Nenhuma').toUpperCase()}*_\n\n`;

            const rarityMap = {
                'comum': '⚪ Comum (Drop Simples)',
                'incomum': '🟢 Incomum (Dungeon Fácil)',
                'rara': '🔵 Rara (Dungeon Normal)',
                'epica': '🟣 Épica (Dungeon Difícil)',
                'lendaria': '🟡 Lendária (Dungeon Insana)',
                'mitica': '🔴 Mítica (Dungeon Infernal)',
                'secreta': '⚫ Secreta (Dungeon Impossível)'
            };

            for (let tipo in rarityMap) {
                let itemsParaClasse = Object.values(LOOT_ITEMS).filter(item => {
                    let t = item.tipo === 'raro' ? 'rara' : item.tipo;
                    if (t !== tipo) return false;
                    if (item.classe && item.classe !== p.classe && item.classe !== baseClass) return false;
                    return true;
                });
                
                txt += `*Caixa ${rarityMap[tipo]}*\n`;
                if (itemsParaClasse.length > 0) {
                    itemsParaClasse.forEach(i => {
                        let poder = ``;
                        if (i.atk > 0) poder += `ATK: ${i.atk} `;
                        if (i.def > 0) poder += `| DEF: ${i.def}`;
                        txt += `└ ⚔️ *${i.nome}* (${poder})\n`;
                    });
                } else {
                    txt += `└ ❌ Nenhum item para sua classe nesta caixa.\n`;
                }
                txt += `\n`;
            }

            txt += `💡 *Nota:* O jogo possui um sistema de "Smart Loot". Os baús sempre droparão **apenas equipamentos úteis para a sua classe**! A chance de tirar os itens listados acima é de 100% ao abrir o baú correspondente.`;
            return sock.sendMessage(from, { text: txt });
        }

        if (sub === 'dungeons' || sub === 'dungeon') {
            let txt = `🏰 *GUIA DE DUNGEONS*\n\n`;
            txt += `Masmorras são desafios contínuos onde você enfrenta monstros até chegar ao Boss Final. Se você sair ou morrer, perde o progresso!\n\n`;
            txt += `*Como entrar?*\n`;
            txt += `Você precisa de uma **Chave**. Fabrique no \`.forjar\` ou consiga derrotando Bosses da Torre.\n\n`;
            txt += `*Dificuldades:*\n`;
            txt += `🟢 Fácil (Rei Goblin) - Chave Fácil\n`;
            txt += `🔵 Normal (Troll Ancião) - Chave Normal\n`;
            txt += `🟣 Difícil (Fênix) - Chave Difícil\n`;
            txt += `🔴 Insana (Rei Lich) - Chave Insana\n`;
            txt += `🔥 Infernal (Deus Caído) - Chave Infernal\n`;
            txt += `☠️ Impossível (Dragão Primordial) - Chave Divina\n\n`;
            txt += `*Recompensas:*\n`;
            txt += `Ao derrotar o Boss Final, você ganha a **Caixa** referente àquela dificuldade (veja \`.help chests\`). Além disso, tem chance de recuperar a própria chave ou até ganhar a chave da próxima dificuldade!\n`;
            return sock.sendMessage(from, { text: txt });
        }

        if (sub === 'torre' || sub === 'tower') {
            let txt = `🗼 *GUIA DA TORRE INFINITA*\n\n`;
            txt += `A torre é um desafio onde os inimigos ficam progressivamente mais fortes. Cada andar aumenta a vida e ataque do inimigo.\n\n`;
            txt += `*Bosses da Torre:*\n`;
            txt += `A cada 10 andares, você enfrenta um **Chefe do Andar**. Eles são baseados nos bosses principais do jogo com seus status multiplicados.\n\n`;
            txt += `*Drops 100% Garantidos:*\n`;
            txt += `Ao derrotar um Boss da torre (andares múltiplos de 10), você ganha **100% de chance** de dropar a Chave da Dungeon correspondente àquele nível.\n`;
            txt += `Andar 10: Chave Fácil\n`;
            txt += `Andar 20: Chave Normal\n`;
            txt += `Andar 30: Chave Difícil\n`;
            txt += `Andar 40: Chave Insana\n`;
            txt += `Andar 50: Chave Infernal\n`;
            txt += `Andar 60 (Topo atual): Chave Divina\n\n`;
            txt += `Subir na torre é a melhor maneira de farmar chaves gratuitamente e testar sua força limite!\n`;
            return sock.sendMessage(from, { text: txt });
        }

        let txt = `📖 *CENTRAL DE AJUDA*\n\n`;
        txt += `Escolha uma categoria:\n`;
        txt += `👉 *.help drops* - Veja todos os itens e monstros que dropam\n`;
        txt += `👉 *.help chests* - Veja os baús e loots da sua classe\n`;
        txt += `👉 *.help dungeons* - Guia sobre as masmorras\n`;
        txt += `👉 *.help torre* - Guia sobre a Torre Infinita\n`;
        txt += `👉 *.help faq* - Dúvidas Frequentes\n`;
        txt += `👉 *.help skills* - Lista as magias das classes\n`;
        txt += `👉 *.tutorial* - Para ver o guia completo de como jogar\n`;
        return sock.sendMessage(from, { text: txt });
    }

    // 📖 TUTORIAL COMPLETO
    if (command === 'tutorial' || command === 'comecar' || command === 'inicio') {
        let t = ``;

        t += `👑 *MANUAL DO VIAJANTE - MONARCAS RPG* 👑\n`;
        t += `_Leia com atenção, este é o guia definitivo para sobreviver e dominar o reino._\n\n`;

        t += `━━━━━━━━━━━━━━━━━━━━\n`;
        t += `*📌 1. PRIMEIROS PASSOS (CONTA E CLASSE)*\n`;
        t += `Para começar, você precisa criar sua conta. Digite *.classe* para ler a descrição de cada classe disponível.\n`;
        t += `👉 *Como criar:* Digite \`.classe [nome da classe]\` (ex: *.classe mago*).\n`;
        t += `👉 *Status:* STR (Força) aumenta dano físico. INT (Inteligência) aumenta dano mágico. VIT (Vitalidade) dá HP. DEX (Destreza) ajuda a não errar golpes.\n\n`;

        t += `━━━━━━━━━━━━━━━━━━━━\n`;
        t += `*⚔️ 2. COMBATE BÁSICO E CURA*\n`;
        t += `Sua principal fonte de XP e Ouro será caçar monstros.\n`;
        t += `👉 *.explorar*: Encontra um monstro no mundo aberto.\n`;
        t += `👉 *.atacar*: Dá um golpe físico ou mágico básico.\n`;
        t += `👉 *.skills*: Mostra o seu grimório de magias desbloqueadas. Use \`.skill [nome]\` em combate.\n`;
        t += `👉 *.curar*: Fora de batalha, restaura HP/MP (30s cooldown). *Em batalha, só funciona até o Nível 10!* Depois disso, use poções ou skills.\n`;
        t += `👉 *.usar [pocao]*: Usa poções. Novas poções curam % de vida/mana, ou dão Buffs de ATK/DEF durante a batalha.\n`;
        t += `👉 *.fugir*: Tem chance de escapar vivo (Bosses têm chance menor!).\n\n`;

        t += `━━━━━━━━━━━━━━━━━━━━\n`;
        t += `*📊 3. EVOLUÇÃO E ATRIBUTOS*\n`;
        t += `Ao ganhar XP matando monstros e fazendo missões, você sobe de nível.\n`;
        t += `👉 *.perfil*: Mostra toda a sua ficha técnica (Atributos, Guilda, Local atual).\n`;
        t += `👉 *.upar [attr] [qtd]*: A cada nível você ganha 5 pontos. Distribua com, por exemplo, *.upar int 5*.\n`;
        t += `👉 *.treinar*: Use ouro no Mestre de Treino. *.treinar xp* compra experiência, *.treinar ponto* compra pontos de atributo soltos.\n\n`;

        t += `━━━━━━━━━━━━━━━━━━━━\n`;
        t += `*🌍 4. EXPLORAÇÃO, DUNGEONS E TORRE*\n`;
        t += `O jogo se passa em várias regiões. Monstros mais fortes exigem regiões mais perigosas.\n`;
        t += `👉 *.viajar*: Veja para quais regiões você tem nível para ir.\n`;
        t += `👉 *.clima*: O clima (chuva, sol, neve) dá buffs e nerfs nas classes. Neve fortalece gelo, Sol fortalece fogo, etc.\n`;
        t += `👉 *.dungeon*: Entre em masmorras. Dungeons têm várias salas consecutivas. Ao vencer todas, você ganha Loots valiosos. Digite \`.help dungeons\` para saber mais.\n`;
        t += `👉 *.torre*: A torre aumenta a dificuldade a cada andar. A cada 10 andares você enfrenta um Boss que dropa Chaves de Dungeon com 100% de chance! Digite \`.help torre\` para saber mais.\n`;
        t += `👉 *.abrir [caixa]*: Abre a caixa que você ganhou do Boss da Dungeon para conseguir equipamentos para a sua classe.\n\n`;

        t += `━━━━━━━━━━━━━━━━━━━━\n`;
        t += `*⚒️ 5. PROFISSÕES (FARM PACÍFICO)*\n`;
        t += `Não quer lutar? Trabalhe!\n`;
        t += `👉 *.minerar / .lenhar / .pescar / .coletar*: Comandos de farm com tempo de espera (cooldown). Dão XP, materiais, ervas e peixes.\n`;
        t += `👉 *.forjar*: O Ferreiro cria armas e chaves de dungeon usando os minérios/madeiras que você coletou.\n`;
        t += `👉 *.alquimia*: Misture as ervas coletadas para criar poções de cura percentual, poções de Buff de batalha, ou multiplicadores de XP.\n\n`;

        t += `━━━━━━━━━━━━━━━━━━━━\n`;
        t += `*💰 6. ECONOMIA E CASSINO*\n`;
        t += `👉 *.inv*: Abre sua mochila e mostra todos os seus materiais e dinheiro.\n`;
        t += `👉 *.vender [item] [qtd]* ou *.vender tudo*: Ganhe dinheiro limpo vendendo seu farm.\n`;
        t += `👉 *.banco*: Guarde dinheiro no banco para não perder se morrer ou apostar.\n`;
        t += `👉 *.loja*: Compre Pets que te dão status bônus.\n`;
        t += `👉 *.apostar [valor]*: Jogue na roleta de cassino e tente dobrar seu ouro.\n\n`;

        t += `━━━━━━━━━━━━━━━━━━━━\n`;
        t += `*🛡️ 7. SISTEMA DE GUILDAS (MULTIPLAYER)*\n`;
        t += `Junte-se aos seus amigos para ficarem mais fortes.\n`;
        t += `👉 *.guilda criar [nome]*: Funde seu clã (custa 10.000g).\n`;
        t += `👉 *.guilda entrar [nome]*: Entre no clã de um amigo.\n`;
        t += `👉 *.guilda depositar [valor]*: Ajude a encher o cofre do clã.\n`;
        t += `👉 *.guilda buffs*: (Apenas Líder/Vice) Compre bônus passivos de EXP e OURO que afetam *todos os membros do clã* durante batalhas e coletas! Aumente também o limite de membros usando ouro do cofre com *.guilda upar*.\n\n`;

        t += `━━━━━━━━━━━━━━━━━━━━\n`;
        t += `*⚡ 8. ENDGAME (REBIRTH)*\n`;
        t += `👉 Chegou no Nível 50? Use *.rebirth* para ver o ritual. Você volta ao Nível 1, ganha atributos permanentes e eleva seu Nível Máximo.\n`;
        t += `👉 *Evolução de Classe:* A partir do Rebirth 1, sua classe poderá evoluir para *diferentes ramificações* (Ex: Guerreiro ➜ Paladino ou Berserker). Digite *.classe* após renascer para ver e escolher seu destino!\n\n`;

        t += `DICA: Digite *.menu* se esquecer os comandos!\nBom jogo, monarca!`;

        return await sock.sendMessage(from, { text: t });
    }

    if (command === 'gift') {
        if (args.length === 0) return sock.sendMessage(from, { text: "⚠️ Uso: .gift [código]" });
        let p = db[user];
        if (!p) return sock.sendMessage(from, { text: "❌ Você precisa criar um personagem primeiro com .classe!" });
        
        let code = args[0].toUpperCase();
        let giftData = GIFTS[code];
        
        if (!giftData) {
            return sock.sendMessage(from, { text: "❌ Código de gift inválido ou expirado." });
        }

        // Setup global variables tracking
        db._VARS_ = db._VARS_ || {};
        db._VARS_.gifts = db._VARS_.gifts || {};
        db._VARS_.gifts[code] = db._VARS_.gifts[code] || { count: 0, users: [] };

        let giftState = db._VARS_.gifts[code];

        if (giftState.users.includes(user)) {
            return sock.sendMessage(from, { text: "❌ Você já resgatou este gift!" });
        }

        if (giftData.limite && giftState.count >= giftData.limite) {
            return sock.sendMessage(from, { text: "❌ Este gift já atingiu o limite máximo de resgates!" });
        }

        // Apply rewards
        let t = `🎁 *GIFT RESGATADO COM SUCESSO!*\n*${giftData.desc || 'Presente'}*\n\n`;
        if (giftData.xp) {
            p.xp += giftData.xp;
            t += `✨ +${giftData.xp} XP\n`;
        }
        if (giftData.ouro) {
            p.moedas = (p.moedas || 0) + giftData.ouro;
            t += `💰 +${giftData.ouro} Ouro\n`;
        }
        if (giftData.pontos) {
            p.pontos += giftData.pontos;
            t += `⭐ +${giftData.pontos} Pontos de Atributo\n`;
        }
        if (giftData.item) {
            if (!p.materiais) p.materiais = {};
            p.materiais[giftData.item] = (p.materiais[giftData.item] || 0) + 1;
            t += `🎒 +1 ${giftData.item.replace(/_/g, ' ').toUpperCase()}\n`;
        }
        if (giftData.acao === 'reset_stats') {
            let ptsGastos = (p.str - 5) + (p.int - 5) + (p.dex - 5) + (p.vit - 5);
            if (ptsGastos > 0) {
                p.pontos += ptsGastos;
                p.str = 5; p.int = 5; p.dex = 5; p.vit = 5;
                t += `🔄 *RESET DE STATUS!*\nTodos os seus atributos voltaram para 5 e você recuperou ${ptsGastos} pontos livres!\n`;
            } else {
                t += `ℹ️ Você ainda não distribuiu nenhum ponto para resetar.\n`;
            }
        }

        giftState.users.push(user);
        giftState.count += 1;
        
        fs.writeJsonSync(playersPath, db);
        return sock.sendMessage(from, { text: t });
    }

    if (command === 'resgatar') {
        let p = db[user];
        if (!p) return sock.sendMessage(from, { text: "❌ Você precisa criar um personagem primeiro com .classe!" });

        if (!db._VARS_ || !db._VARS_.drops || !db._VARS_.drops[from]) {
            return sock.sendMessage(from, { text: "❌ Nenhuma caixa misteriosa ativa neste grupo no momento!" });
        }

        let drop = db._VARS_.drops[from];
        p.moedas = (p.moedas || 0) + drop.ouro;
        p.xp += drop.xp;

        // Limpa o drop do grupo
        delete db._VARS_.drops[from];
        fs.writeJsonSync(playersPath, db);

        return sock.sendMessage(from, { text: `🎉 *CAIXA ABERTA!*\n\n👑 *@${user.split('@')[0]}* foi o mais rápido e pegou:\n💰 ${drop.ouro} Ouro\n✨ ${drop.xp} XP`, mentions: [user] });
    }

    return false; // Retorna false se não achou comando
}
module.exports = { comandosGerais };
