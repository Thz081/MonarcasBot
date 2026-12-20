// 📂 src/comandos/aventura.js
const fs = require('fs-extra');
const { MOBS, ITENS, POCOES, SKILLS, LOCAIS, CLASSES, CLASS_SKILLS, SKILL_TREE } = require('../dados/constantes');
const { calcularStatus, renderizarBatalha, renderizarDungeon } = require('../engine/sistemas');

async function comandosAventura(sock, from, message, db, user, command, args, climaGlobal, playersPath) {
    let p = db[user];



    // ==========================================================
    // 🌲 EXPLORAR (MUNDO ABERTO)
    // ==========================================================
    if (command === 'explorar') {
        if (!db[user]) return sock.sendMessage(from, { text: "❌ Crie conta com .classe" });
        if (p.hp < 10) return sock.sendMessage(from, { text: "🚑 Você está muito ferido! Use .curar" });

        // Se já estiver em combate
        if (p.combate && p.combate.ativo) {
            try {
                let c = p.combate;
                // Se for mob de dungeon, usa fundo dungeon, senão usa o local do player
                let localImg = c.isDungeonMob ? 'dungeon' : p.local; 
                
                let buffer = await renderizarBatalha(p, c.inimigo, c.hpInimigo, c.maxHpInimigo, localImg, climaGlobal);
                
                await sock.sendMessage(from, {
                    image: buffer,
                    caption: `⚠️ *VOCÊ JÁ ESTÁ EM LUTA!*\n\n👹 *${c.inimigo.toUpperCase()}* (HP: ${c.hpInimigo}/${c.maxHpInimigo})\n\n👇 *AÇÕES:*\n🗡️ .atacar\n🔥 .skill\n🧪 .pocoes\n🏃 .fugir`
                });
            } catch (e) {
                sock.sendMessage(from, { text: "⚠️ Você já está em luta! Use .atacar, .skill, .pocoes ou .fugir" });
            }
            return true;
        }

        let area = LOCAIS[p.local];
        if (!area || !area.mobs) return sock.sendMessage(from, { text: "❌ Local vazio ou inválido." });

        let pool = [...area.mobs];
        if (area.bosses && p.nivel > area.nivel) {
            let niveisAcima = p.nivel - area.nivel;
            let extraCopies = Math.floor(niveisAcima); // 1 cópia extra de cada boss por nível acima
            if (extraCopies > 0) {
                extraCopies = Math.min(extraCopies, 100); // Limite alto pra não estourar a RAM
                for (let i = 0; i < extraCopies; i++) {
                    pool.push(...area.bosses);
                }
            }
        }
        
        let mobName = pool[Math.floor(Math.random() * pool.length)];
        let baseMob = MOBS[mobName];

        if (!baseMob) return sock.sendMessage(from, { text: `❌ Erro: Monstro ${mobName} não existe nos dados.` });

        db[user].combate = {
            ativo: true,
            inimigo: mobName,
            hpInimigo: baseMob.hp,
            maxHpInimigo: baseMob.hp,
            atkInimigo: baseMob.atk,
            xp: baseMob.xp,
            gold: baseMob.gold,
            drop: baseMob.drop
        };

        let stats = calcularStatus(p, climaGlobal);
        p.maxHp = stats.maxHp;
        fs.writeJsonSync(playersPath, db);
        await sock.sendMessage(from, { text: `🔍 Explorando *${area.nome}*...` });

        try {
            let buffer = await renderizarBatalha(p, mobName, baseMob.hp, baseMob.hp, p.local, climaGlobal);
            
            if (!buffer) {
                // Se a API falhou/timeout, manda em texto direto pra não travar!
                await sock.sendMessage(from, { 
                    text: `⚔️ *UM INIMIGO APARECEU!* (Aviso: Imagem falhou)\n\n👹 *${mobName.toUpperCase()}*\n❤️ HP: ${baseMob.hp}  |  ⚔️ ATK: ${baseMob.atk}\n\n👇 *AÇÕES:*\n🗡️ .atacar\n🔥 .skill\n🧪 .pocoes\n🏃 .fugir` 
                });
            } else {
                await sock.sendMessage(from, {
                    image: buffer,
                    caption: `⚔️ *UM INIMIGO APARECEU!* ⚔️\n\n👹 *${mobName.toUpperCase()}*\n❤️ HP: ${baseMob.hp}  |  ⚔️ ATK: ${baseMob.atk}\n\n👇 *AÇÕES:*\n🗡️ .atacar\n🔥 .skill\n🧪 .pocoes\n🏃 .fugir`
                });
            }
        } catch (err) {
            console.log("Erro img explorar:", err);
            await sock.sendMessage(from, { text: `⚔️ *${mobName.toUpperCase()}* apareceu! (Erro crítico ao processar imagem)` });
        }
        return true;
    }

    // ==========================================================
    // ⚔️ SISTEMA DE COMBATE
    // ==========================================================
    const comandosBatalha = ['atacar', 'skill', 'skills', 'fugir'];

    if (comandosBatalha.includes(command)) {
        if (!db[user]) return sock.sendMessage(from, { text: "❌ Crie sua conta com .classe" });
        p = db[user];

        // 🛑 CENÁRIO A: NÃO ESTÁ LUTANDO
        if (!p.combate || !p.combate.ativo) {
            if (command === 'atacar' || command === 'fugir') return sock.sendMessage(from, { text: "❌ Você não está em batalha! Use .explorar." });
            return true;
        }

        // 🔥 CENÁRIO B: COMBATE
        let c = p.combate;
        let s = calcularStatus(p, climaGlobal);
        let log = "";
        let turnoPlayer = false;

        // --- FUGIR ---
        if (command === 'fugir') {
            if (c.isDungeonBoss) {
                 return sock.sendMessage(from, { text: "🚫 *VOCÊ NÃO PODE FUGIR DO BOSS!*" });
            }
            
            let chanceFuga = 0.5; // 50% padrão
            if (c.inimigo === 'rei_lich') chanceFuga = 0.05;
            if (c.inimigo === 'deus_caido') chanceFuga = 0.01;

            if (Math.random() < chanceFuga) {
                delete p.combate;
                fs.writeJsonSync(playersPath, db);
                return sock.sendMessage(from, { text: "🏃💨 Você fugiu com sucesso!" });
            } else {
                const mensagensFalha = [
                    "🚫 Você tropeçou numa pedra e caiu de cara no chão!",
                    "🚫 Tentou correr, mas esqueceu que estava com cãibra na perna!",
                    "🚫 Tentou correr, mas se correr o bicho pega e se ficar o bicho come!",
                    "🚫 Você virou as costas pra fugir e quase tomou uma chifrada!",
                    "🚫 Suas pernas tremeram tanto de medo que você não saiu do lugar!",
                    "🚫 Tentou dar o fora, mas escorregou e caiu de bunda no chão!",
                    "🚫 Correu pra direção errada e deu de cara com o monstro de novo!"
                ];
                let falhaMsg = mensagensFalha[Math.floor(Math.random() * mensagensFalha.length)];
                log += `${falhaMsg}\n`;
                turnoPlayer = true;
            }
        }

        // --- ATACAR ---
        if (command === 'atacar') {
            let passivas = CLASSES[(p.classe || '').toLowerCase()]?.passiva_combate || {};
            let hitChance = 0.85 + (p.dex * 0.005);
            if (Math.random() < hitChance) {
                let critRate = (CLASSES[p.classe] ? CLASSES[p.classe].crit : 0.1) + (passivas.chance_critica || 0);
                let isCrit = Math.random() < critRate;
                let buffAtk = c.buff_atk ? (1 + c.buff_atk) : 1;
                
                let danoBase = Math.floor(s.atkTotal * buffAtk * (isCrit ? 1.5 : 1));
                if (passivas.dano_fisico) danoBase = Math.floor(danoBase * (1 + passivas.dano_fisico)); // Aplica passiva de dano físico

                let reducaoMob = Math.floor((c.atkInimigo || 5) * 0.2);
                let dano = Math.max(1, danoBase - reducaoMob);

                c.hpInimigo -= dano;
                p.mp = Math.min(s.maxMp, p.mp + 5);
                log += `🗡️ Você causou *${dano}* dano${isCrit ? ' 💥' : ''}. (+5 MP)\n`;

                if (passivas.roubo_vida) {
                    let curaRoubo = Math.floor(dano * passivas.roubo_vida);
                    p.hp = Math.min(s.maxHp, p.hp + curaRoubo);
                    log += `🩸 Você roubou *${curaRoubo}* de vida!\n`;
                }

            } else {
                log += "💨 Você errou o ataque!\n";
            }
            turnoPlayer = true;
        }

        // --- SKILL ---
        if (command === 'skill' || command === 'skills') {
            let skillNome = args.join('_').toLowerCase();
            let classeKey = (p.classe || '').toLowerCase();
            let arvore = SKILL_TREE[classeKey] || [];
            // Pega todas as skills que o jogador já tem nível para usar
            let minhasSkills = [...new Set(arvore.filter(s => p.nivel >= s.nivel).map(s => s.nome))];

            if (minhasSkills.length === 0) return sock.sendMessage(from, { text: `❌ Erro: Classe ${p.classe} não possui skills desbloqueadas no nível atual.` });

            if (!skillNome) {
                let lista = minhasSkills.map(s => {
                    let d = SKILLS[s];
                    if (!d) return "";
                    let custoMP = d.custo || (d.danoMult ? Math.floor(d.danoMult * 15) : (d.cura ? Math.floor(d.cura * 0.5) : 20));
                    let atalho = d.nome.replace(/[^a-zA-ZáéíóúãõçÁÉÍÓÚÃÕÇ ]/g, '').trim().split(' ')[0].toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                    return `🔹 *${d.nome}* [Atalho: ${atalho}] (${custoMP} MP)`;
                }).join('\n');
                return sock.sendMessage(from, { text: `📜 *SUAS SKILLS DISPONÍVEIS*\n\n${lista}\n\n👉 Para usar digite: *.skill [atalho]*` });
            }

            let skillStr = args.join(' ').toLowerCase();
            const removeAcentos = (str) => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            let skillStrLimpo = removeAcentos(skillStr);

            let skillFound = minhasSkills.find(s => {
                if (s === skillNome) return true;
                if (!SKILLS[s]) return false;
                let nomeLimpo = removeAcentos(SKILLS[s].nome.toLowerCase());
                return nomeLimpo.includes(skillStrLimpo);
            });

            if (!skillFound) {
                return sock.sendMessage(from, { text: `❌ Você não possui a skill "${args.join(' ')}" ou não tem nível para ela.` });
            }

            let skillData = SKILLS[skillFound];
            if (!skillData) return sock.sendMessage(from, { text: `❌ Erro: Dados da skill não encontrados.` });
            
            let custoMP = skillData.custo || (skillData.danoMult ? Math.floor(skillData.danoMult * 15) : (skillData.cura ? Math.floor(skillData.cura * 0.5) : 20));
            
            if (p.mp < custoMP) return sock.sendMessage(from, { text: `❌ *SEM MANA!* Requer ${custoMP} MP.` });

            p.mp -= custoMP;

            if (skillData.cura) {
                let curaReal = skillData.cura;
                let passivas = CLASSES[classeKey]?.passiva_combate || {};
                if (passivas.cura_bonus) curaReal = Math.floor(curaReal * (1 + passivas.cura_bonus));
                p.hp = Math.min(s.maxHp, p.hp + curaReal);
                log += `✨ ${skillData.nome}: Curou *${curaReal}* HP!\n`;
            } else {
                let buffAtk = c.buff_atk ? (1 + c.buff_atk) : 1;
                let mult = skillData.danoMult || 1;
                let danoMagico = Math.floor(s.atkTotal * buffAtk * mult);
                
                // Aplicar passiva de dano da classe
                let passivas = CLASSES[classeKey]?.passiva_combate || {};
                if (passivas.dano_magico && CLASSES[classeKey].tipo === 'magico') {
                    danoMagico = Math.floor(danoMagico * (1 + passivas.dano_magico));
                } else if (passivas.dano_fisico && CLASSES[classeKey].tipo === 'fisico') {
                    danoMagico = Math.floor(danoMagico * (1 + passivas.dano_fisico));
                }

                if (skillData.roubo || passivas.roubo_vida) {
                    let pctRoubo = (skillData.roubo || 0) + (passivas.roubo_vida || 0);
                    let curaRoubo = Math.floor(danoMagico * pctRoubo);
                    p.hp = Math.min(s.maxHp, p.hp + curaRoubo);
                    log += `🩸 ${skillData.nome}: Roubou *${curaRoubo}* de vida!\n`;
                }
                if (skillData.stun) {
                    c.stuns = (c.stuns || 0) + skillData.stun;
                    log += `💨 ${skillData.nome}: Atordoou/Cegou o inimigo por ${skillData.stun} turno(s)!\n`;
                }
                c.hpInimigo -= danoMagico;
                log += `🔥 ${skillData.nome}: CAUSOU *${danoMagico}* DANO!\n`;
            }
            turnoPlayer = true;
        }

        // ==========================================================
        // 🏆 VITÓRIA 
        // ==========================================================
        if (c.hpInimigo <= 0) {
            let ganhoXP = c.xp;
            let ganhoOuro = c.gold; // Revertido para o normal

            // Poção de XP (2x XP)
            if (p.buff_xp_ate) {
                if (Date.now() <= p.buff_xp_ate) {
                    ganhoXP *= (p.buff_xp_valor || 2);
                } else {
                    delete p.buff_xp_ate;
                }
            }

            // Buff de Ouro (Ex: Titã Colossal)
            if (p.buff_ouro_ate) {
                if (Date.now() <= p.buff_ouro_ate) {
                    ganhoOuro *= (p.buff_ouro_valor || 2);
                } else {
                    delete p.buff_ouro_ate;
                }
            }

            // Aplica Buffs da Guilda
            if (p.guilda && db.guildas && db.guildas[p.guilda]) {
                let g = db.guildas[p.guilda];
                if (g.buff_xp) ganhoXP += Math.floor(ganhoXP * (g.buff_xp / 100));
                if (g.buff_dinheiro) ganhoOuro += Math.floor(ganhoOuro * (g.buff_dinheiro / 100));
            }

            // Aplica Bônus de Rebirth
            if (p.rebirth > 0) {
                let bonusXpRebirth = Math.floor(c.xp * (p.rebirth * 0.20)); // +20% por rebirth
                let bonusOuroRebirth = Math.floor(c.gold * (p.rebirth * 0.10)); // +10% por rebirth
                ganhoXP += bonusXpRebirth;
                ganhoOuro += bonusOuroRebirth;
            }

            p.xp += ganhoXP;
            p.moedas += ganhoOuro;
            let extraMsg = "";

            // 1. DUNGEON / RAID
            if (c.isDungeonBoss) {
                let caixaGanho = c.dropCaixa || 'caixa_comum';
                if (!p.materiais) p.materiais = {};
                p.materiais[caixaGanho] = (p.materiais[caixaGanho] || 0) + 1;
                extraMsg += `\n\n🎉 *DUNGEON COMPLETADA!* 🎉\n📦 VOCÊ RECEBEU: *${caixaGanho.toUpperCase()}*!`;
                
                // Chance de dropar chaves
                if (p.dungeon_estado && p.dungeon_estado.dificuldade) {
                    let diffAtual = p.dungeon_estado.dificuldade;
                    let mapChaves = {
                        'facil': { mesma: 'chave_facil', sup: 'chave_normal' },
                        'normal': { mesma: 'chave_normal', sup: 'chave_dificil' },
                        'dificil': { mesma: 'chave_dificil', sup: 'chave_insana' },
                        'insana': { mesma: 'chave_insana', sup: 'chave_infernal' },
                        'infernal': { mesma: 'chave_infernal', sup: 'chave_divina' },
                        'impossivel': { mesma: 'chave_divina', sup: null }
                    };
                    
                    if (mapChaves[diffAtual]) {
                        if (Math.random() < 0.20) { // 20% mesma chave
                            p.materiais[mapChaves[diffAtual].mesma] = (p.materiais[mapChaves[diffAtual].mesma] || 0) + 1;
                            extraMsg += `\n🔑 *Recuperação:* 1x ${mapChaves[diffAtual].mesma.toUpperCase()}!`;
                        }
                        if (Math.random() < 0.10 && mapChaves[diffAtual].sup) { // 10% chave superior
                            p.materiais[mapChaves[diffAtual].sup] = (p.materiais[mapChaves[diffAtual].sup] || 0) + 1;
                            extraMsg += `\n🌟 *DROP ÉPICO:* 1x ${mapChaves[diffAtual].sup.toUpperCase()}!`;
                        }
                    }
                }
                
                delete p.dungeon_estado;
            } 
            else if (c.isDungeonMob) {
                // ⚠️ AQUI ESTAVA O ERRO!
                // NÃO AVANÇA SALA AUTOMATICAMENTE MAIS!
                // O player tem que digitar .dungeon para avançar.
                extraMsg += `\n🚪 *CAMINHO LIVRE!*\n👉 Use *.dungeon* para ir para a Sala ${p.dungeon_estado.sala + 1}.`;
            }

            // 2. TORRE
            if (c.isTorre) {
                if (p.torre % 10 === 0) {
                    extraMsg += `\n\n🎁 *DROP DE BOSS DA TORRE!*`;
                    
                    let chaveDropada = '';
                    let caixaDropada = '';

                    if (p.torre === 10) { chaveDropada = 'chave_facil'; caixaDropada = 'caixa_incomum'; }
                    else if (p.torre === 20) { chaveDropada = 'chave_normal'; caixaDropada = 'caixa_rara'; }
                    else if (p.torre === 30) { chaveDropada = 'chave_dificil'; caixaDropada = 'caixa_epica'; }
                    else if (p.torre === 40) { chaveDropada = 'chave_insana'; caixaDropada = 'caixa_lendaria'; }
                    else if (p.torre === 50) { chaveDropada = 'chave_infernal'; caixaDropada = 'caixa_mitica'; }
                    else if (p.torre === 60) { chaveDropada = 'chave_divina'; caixaDropada = 'caixa_mitica'; }

                    if (chaveDropada) {
                        if (!p.materiais) p.materiais = {};
                        p.materiais[chaveDropada] = (p.materiais[chaveDropada] || 0) + 1;
                        p.materiais[caixaDropada] = (p.materiais[caixaDropada] || 0) + 1;
                        extraMsg += `\n🔑 *GARANTIDO:* 1x ${chaveDropada.toUpperCase()}!`;
                        extraMsg += `\n📦 *GARANTIDO:* 1x ${caixaDropada.toUpperCase()}!`;
                    }

                    let sorte = Math.random();
                    if (sorte < 0.10) {
                        if (!p.materiais) p.materiais = {};
                        p.materiais['diamante'] = (p.materiais['diamante'] || 0) + 1;
                        extraMsg += `\n💎 *MEGA SORTE!* 1x DIAMANTE!`;
                    } else if (sorte < 0.50) {
                        let bonusGold = c.gold * 5;
                        p.moedas += bonusGold;
                        extraMsg += `\n💰 +${bonusGold} Ouro Extra!`;
                    }
                }
                p.torre = (p.torre || 0) + 1;
                extraMsg += `\n🗼 *SUBIU!* Bem-vindo ao Andar ${p.torre}.`;
            }

            // 3. DROP COMUM (Fora da Torre)
            if (!c.isTorre && c.drop) {
                let baseChance = c.drop.chance || 0.4;
                if (p.buff_sorte_ate && Date.now() <= p.buff_sorte_ate) {
                    baseChance *= (p.buff_sorte_valor || 2);
                } else if (p.buff_sorte_ate) {
                    delete p.buff_sorte_ate;
                    delete p.buff_sorte_valor;
                }

                if (Math.random() < baseChance) {
                    if (!p.materiais) p.materiais = {};
                    let itemDrop = c.drop.item;
                    p.materiais[itemDrop] = (p.materiais[itemDrop] || 0) + 1;
                    extraMsg += `\n🎒 DROP: ${itemDrop.toUpperCase()}`;
                }
            }

            // 4. MISSÕES (GUILDA E NPC)
            if (p.missao && p.missao.alvo === c.inimigo.toLowerCase() && p.missao.qtd > 0) {
                p.missao.qtd--;
                if (p.missao.qtd <= 0) {
                    let premioOuro = p.missao.premio || 0;
                    let premioXP = p.missao.xp || 0;

                    if (p.missao.isGuilda) {
                        if (!db.guildas) db.guildas = {};
                        let g = db.guildas[p.missao.guildaNome];
                        // Verifica se guilda tem ouro pra pagar
                        if (g && g.cofre >= premioOuro) {
                            g.cofre -= premioOuro;
                            p.moedas += premioOuro;
                            p.xp += premioXP;
                            extraMsg += `\n✅ MISSÃO DA GUILDA CUMPRIDA! (+${premioOuro}g)`;
                        } else {
                            p.xp += premioXP;
                            extraMsg += `\n⚠️ GUILDA SEM FUNDOS! (Recebeu apenas XP)`;
                        }
                    } else {
                        p.moedas += premioOuro;
                        p.xp += premioXP;
                        extraMsg += `\n✅ MISSÃO COMPLETA! (+${premioOuro}g)`;
                    }
                    p.missao = null;
                }
            }

            // 5. LEVEL UP
            let nivelMaximo = 50 + ((p.rebirth || 0) * 100);
            let upou = 0;
            while (p.xp >= p.nivel * 500 && p.nivel < nivelMaximo) {
                p.xp -= p.nivel * 500;
                p.nivel++;
                p.pontos += 5;
                upou++;
            }
            if (upou > 0) {
                let novos = calcularStatus(p, climaGlobal);
                p.hp = novos.maxHp;
                p.mp = novos.maxMp;
                extraMsg += `\n🎉 LEVEL UP! Você subiu ${upou} nível(is)! (Nvl ${p.nivel})`;
            }
            if (p.nivel >= nivelMaximo && p.xp >= p.nivel * 500) {
                p.xp = (p.nivel * 500) - 1;
                extraMsg += `\n⚠️ *NÍVEL MÁXIMO!* (.rebirth)`;
            }

            delete p.combate;
            fs.writeJsonSync(playersPath, db);
            return sock.sendMessage(from, { text: `🏆 *VITÓRIA!* \nInimigo: ${c.inimigo.toUpperCase()}\n+${ganhoXP} XP | +${ganhoOuro} Ouro${extraMsg}` });
        }

        // 💢 TURNO DO MONSTRO
        if (turnoPlayer) {
            if (c.stuns && c.stuns > 0) {
                c.stuns--;
                log += `😵 ${c.inimigo.toUpperCase()} está cego/atordoado e pulou o turno!\n`;
            } else {
                let buffDef = c.buff_def ? (1 + c.buff_def) : 1;
                let danoMobBruto = Math.floor((c.atkInimigo || 5) * (0.8 + Math.random() * 0.4));
                let danoMob = Math.max(1, danoMobBruto - Math.floor((s.defTotal * buffDef) / 2));
                
                // Aplica passiva de redução de dano se existir
                let passivas = CLASSES[(p.classe || '').toLowerCase()]?.passiva_combate || {};
                if (passivas.reducao_dano) {
                    danoMob = Math.max(1, Math.floor(danoMob * (1 - passivas.reducao_dano)));
                }

                p.hp -= danoMob;
                log += `💢 ${c.inimigo.toUpperCase()} atacou: -${danoMob} HP\n`;
            }
        }

        // ☠️ DERROTA
        if (p.hp <= 0) {
            p.hp = 1; delete p.combate;
            if(p.dungeon_estado) delete p.dungeon_estado; // Perde dungeon se morrer
            fs.writeJsonSync(playersPath, db);
            return sock.sendMessage(from, { text: `${log}\n☠️ *GAME OVER*...` });
        }

        fs.writeJsonSync(playersPath, db);

        // 🖼️ RENDERIZA A BATALHA
        try {
            // Se for dungeon, força o background dungeon
            let localImg = c.isDungeonMob ? 'dungeon' : p.local;
            let buffer = await renderizarBatalha(p, c.inimigo, c.hpInimigo, c.maxHpInimigo, localImg, climaGlobal);
            
            await sock.sendMessage(from, {
                image: buffer,
                caption: `⚔️ *COMBATE EM ANDAMENTO*\n\n${log}\n❤️ ${p.hp}/${s.maxHp}  |  💧 ${p.mp}/${s.maxMp}\n\n👇 *SUA VEZ!*\n🗡️ .atacar\n🔥 .skill\n🧪 .pocoes\n🏃 .fugir`
            });
        } catch (e) {
            sock.sendMessage(from, { text: `${log}\n(Erro visual, continue jogando!)` });
        }
        return true;
    }

    // ==========================================================
    // ❤️ CURAR
    // ==========================================================
    if (command === 'curar') {
        if (!p) return sock.sendMessage(from, { text: "❌ Crie sua conta com .classe primeiro." });

        // Se está em combate e nível maior que 10, bloqueia
        if (p.combate && p.combate.ativo && (p.nivel || 1) > 10) {
            return sock.sendMessage(from, { text: "❌ Aventureiros acima do nível 10 não podem descansar no meio da batalha! Use `.usar pocao_cura_...` ou skills de cura!" });
        }

        const CD_CURAR = 30 * 1000; // 30 segundos
        const agora = Date.now();
        const ultimaCura = p.cd_curar || 0;
        const restante = CD_CURAR - (agora - ultimaCura);

        if (restante > 0) {
            const seg = Math.ceil(restante / 1000);
            return sock.sendMessage(from, { text: `⏳ Aguarde *${seg}s* para se curar novamente.` });
        }

        if (p.moedas < 10) return sock.sendMessage(from, { text: "❌ Falta ouro (10g)." });

        let stats = calcularStatus(p, climaGlobal);
        p.moedas -= 10;
        p.hp = stats.maxHp;
        p.mp = stats.maxMp;
        p.cd_curar = agora;

        fs.writeJsonSync(playersPath, db);
        await sock.sendMessage(from, { text: "💚 *Curado!* HP e MP restaurados." });
        return true;
    }

    // ==========================================================
    // 🧪 VER POÇÕES
    // ==========================================================
    if (command === 'pocoes' || command === 'poções' || command === 'pocao') {
        if (!p) return sock.sendMessage(from, { text: "❌ Crie sua conta com .classe primeiro." });
        let pM = p.materiais || {};
        let listaPocoes = [];
        
        for (let item in pM) {
            if (POCOES[item]) {
                listaPocoes.push(`🔹 *${POCOES[item].nome}* (x${pM[item]})\n   📝 ${POCOES[item].desc}\n   👉 *Exemplo de uso:* \`.usar ${item}\``);
            }
        }
        
        if (listaPocoes.length === 0) {
            return sock.sendMessage(from, { text: "🎒 Você não tem nenhuma poção no inventário!\nCompre com o Alquimista ou crie usando ervas." });
        }
        
        let msgExt = `🧪 *SUAS POÇÕES*\n\n${listaPocoes.join('\n\n')}`;
        
        if (p.buff_xp_ate && p.buff_xp_ate > Date.now()) {
            let minRestantes = Math.ceil((p.buff_xp_ate - Date.now()) / 60000);
            let mult = p.buff_xp_valor || 2;
            msgExt += `\n\n✨ *BUFF DE XP:* ${mult}x por mais ${minRestantes} minuto(s).`;
        }

        if (p.combate && p.combate.ativo) {
            if (p.combate.buff_atk) {
                msgExt += `\n⚔️ *BUFF DE ATAQUE:* +${p.combate.buff_atk * 100}% (Nesta Batalha)`;
            }
            if (p.combate.buff_def) {
                msgExt += `\n🛡️ *BUFF DE DEFESA:* +${p.combate.buff_def * 100}% (Nesta Batalha)`;
            }
        }

        msgExt += `\n\n⚠️ Lembre-se: Poções gastam o seu turno na batalha!`;
        return sock.sendMessage(from, { text: msgExt });
    }

    // ==========================================================
    // 🍷 USAR ITENS (Lógica Completa)
    // ==========================================================
    if (command === 'usar') {
        if (!db[user]) return sock.sendMessage(from, { text: "❌ Crie sua conta com .classe primeiro." });
        let item = args[0]?.toLowerCase();
        const qtdToUse = args[1] === undefined ? 1 : Number(args[1]);
        if (!Number.isSafeInteger(qtdToUse) || qtdToUse < 1) return sock.sendMessage(from, { text: "❌ Informe uma quantidade inteira maior que zero." });

        let p = db[user];
        let s = calcularStatus(p, climaGlobal);

        if (!item) return sock.sendMessage(from, { text: "👉 Exemplo: .usar pocao_vida [quantidade]" });
        if (!p.materiais || !p.materiais[item] || p.materiais[item] < qtdToUse) {
            return sock.sendMessage(from, { text: `❌ Você não possui ${qtdToUse}x desse item na mochila.` });
        }

        let dadosPot = POCOES[item];
        if (!dadosPot) return sock.sendMessage(from, { text: "❌ Este item não é usável." });

        // EFEITOS
        let passivas = CLASSES[(p.classe || '').toLowerCase()]?.passiva_combate || {};
        if (dadosPot.cura_percent) {
            let curaPorPocao = Math.floor(s.maxHp * dadosPot.cura_percent);
            if (passivas.cura_bonus) curaPorPocao = Math.floor(curaPorPocao * (1 + passivas.cura_bonus));
            let curaTotal = curaPorPocao * qtdToUse;
            p.hp = Math.min(s.maxHp, p.hp + curaTotal);
            sock.sendMessage(from, { text: `❤️ Você usou ${qtdToUse}x ${dadosPot.nome} e recuperou ${curaTotal} HP!` });
        }
        else if (dadosPot.cura_mp_percent) {
            let curaMpPorPocao = Math.floor(s.maxMp * dadosPot.cura_mp_percent);
            let curaTotal = curaMpPorPocao * qtdToUse;
            p.mp = Math.min(s.maxMp, p.mp + curaTotal);
            sock.sendMessage(from, { text: `💧 Você usou ${qtdToUse}x ${dadosPot.nome} e recuperou ${curaTotal} MP!` });
        }
        else if (dadosPot.buff_atk) {
            if (!p.combate || !p.combate.ativo) return sock.sendMessage(from, { text: "❌ Poções de buff só podem ser usadas em combate." });
            p.combate.buff_atk = (p.combate.buff_atk || 0) + (dadosPot.buff_atk * qtdToUse);
            sock.sendMessage(from, { text: `💪 Você bebeu ${qtdToUse}x ${dadosPot.nome}! Seu ataque aumentou em ${(dadosPot.buff_atk * qtdToUse * 100).toFixed(0)}% nesta batalha!` });
        }
        else if (dadosPot.buff_def) {
            if (!p.combate || !p.combate.ativo) return sock.sendMessage(from, { text: "❌ Poções de buff só podem ser usadas em combate." });
            p.combate.buff_def = (p.combate.buff_def || 0) + (dadosPot.buff_def * qtdToUse);
            sock.sendMessage(from, { text: `🛡️ Você bebeu ${qtdToUse}x ${dadosPot.nome}! Sua defesa aumentou em ${(dadosPot.buff_def * qtdToUse * 100).toFixed(0)}% nesta batalha!` });
        }
        else if (dadosPot.efeito === 'xp_boost') {
            let tempoAdicional = 5 * 60 * 1000 * qtdToUse;
            let novoMultiplicador = dadosPot.valor || 2;

            if (p.buff_xp_ate && p.buff_xp_ate > Date.now() && p.buff_xp_valor === novoMultiplicador) {
                p.buff_xp_ate += tempoAdicional;
                let minRestantes = Math.ceil((p.buff_xp_ate - Date.now()) / 60000);
                sock.sendMessage(from, { text: `✨ *Poção Estendida!* Você usou ${qtdToUse}x poções e prolongou seu efeito de ${novoMultiplicador}x XP.\n⏳ Tempo total restante: ${minRestantes} minuto(s).` });
            } else {
                p.buff_xp_ate = Date.now() + tempoAdicional;
                p.buff_xp_valor = novoMultiplicador;
                let multiStr = p.buff_xp_valor === 3 ? "o triplo" : "o dobro";
                let minTotal = qtdToUse * 5;
                sock.sendMessage(from, { text: `✨ *Poção de XP ativada!* Você usou ${qtdToUse}x poções e receberá ${multiStr} de XP por ${minTotal} minutos.` });
            }
        }
        else if (dadosPot.efeito === 'sorte_boost') {
            let tempoAdicional = 5 * 60 * 1000 * qtdToUse;
            let novoMultiplicador = dadosPot.valor || 2;

            if (p.buff_sorte_ate && p.buff_sorte_ate > Date.now() && p.buff_sorte_valor === novoMultiplicador) {
                p.buff_sorte_ate += tempoAdicional;
                let minRestantes = Math.ceil((p.buff_sorte_ate - Date.now()) / 60000);
                sock.sendMessage(from, { text: `🍀 *Poção Estendida!* Você usou ${qtdToUse}x poções e prolongou seu efeito de Sorte ${novoMultiplicador}x.\n⏳ Tempo total restante: ${minRestantes} minuto(s).` });
            } else {
                p.buff_sorte_ate = Date.now() + tempoAdicional;
                p.buff_sorte_valor = novoMultiplicador;
                let minTotal = qtdToUse * 5;
                sock.sendMessage(from, { text: `🍀 *Poção de Sorte ativada!* Você usou ${qtdToUse}x poções e receberá o DOBRO de chance de drops em batalhas por ${minTotal} minutos.` });
            }
        }
        else if (dadosPot.efeito === 'hp') {
            let curaTotal = dadosPot.valor * qtdToUse;
            p.hp = Math.min(s.maxHp, p.hp + curaTotal);
            sock.sendMessage(from, { text: `❤️ Recuperou ${curaTotal} HP usando ${qtdToUse}x ${dadosPot.nome}!` });
        }
        else if (dadosPot.efeito === 'mp') {
            let curaTotal = dadosPot.valor * qtdToUse;
            p.mp = Math.min(s.maxMp, p.mp + curaTotal);
            sock.sendMessage(from, { text: `💧 Recuperou ${curaTotal} MP usando ${qtdToUse}x ${dadosPot.nome}!` });
        }
        else if (dadosPot.efeito === 'fugir') {
            qtdToUse = 1; // Óleo de esquiva não faz sentido usar mais de 1
            if (p.combate && p.combate.ativo) {
                if (p.combate.isDungeonBoss) {
                     return sock.sendMessage(from, { text: "🚫 Não funciona em Boss!" });
                }
                delete p.combate;
                sock.sendMessage(from, { text: "💨 *ESCAPOU!* Você usou o óleo e fugiu." });
            } else {
                return sock.sendMessage(from, { text: "❌ Só use em batalha." });
            }
        }
        else if (dadosPot.efeito === 'atk_perm') {
            if (!p.buffs) p.buffs = { atk: 0, def: 0 };
            let maxToAdd = 500 - (p.buffs.atk || 0);
            if (maxToAdd <= 0) return sock.sendMessage(from, { text: "❌ Limite de força atingido (500)." });
            
            let possiblePots = Math.floor(maxToAdd / dadosPot.valor);
            if (qtdToUse > possiblePots && possiblePots > 0) qtdToUse = possiblePots;
            else if (possiblePots === 0) qtdToUse = 1;

            let totalAdicionado = dadosPot.valor * qtdToUse;
            if (p.buffs.atk + totalAdicionado > 500) totalAdicionado = 500 - p.buffs.atk;

            p.buffs.atk = (p.buffs.atk || 0) + totalAdicionado;
            sock.sendMessage(from, { text: `💪 +${totalAdicionado} ATK Permanente (usou ${qtdToUse}x ${dadosPot.nome})! Total: ${p.buffs.atk}/500` });
        }
        else if (dadosPot.efeito === 'def_perm') {
            if (!p.buffs) p.buffs = { atk: 0, def: 0 };
            let maxToAdd = 500 - (p.buffs.def || 0);
            if (maxToAdd <= 0) return sock.sendMessage(from, { text: "❌ Limite de defesa atingido (500)." });
            
            let possiblePots = Math.floor(maxToAdd / dadosPot.valor);
            if (qtdToUse > possiblePots && possiblePots > 0) qtdToUse = possiblePots;
            else if (possiblePots === 0) qtdToUse = 1;

            let totalAdicionado = dadosPot.valor * qtdToUse;
            if (p.buffs.def + totalAdicionado > 500) totalAdicionado = 500 - p.buffs.def;

            p.buffs.def = (p.buffs.def || 0) + totalAdicionado;
            sock.sendMessage(from, { text: `🛡️ +${totalAdicionado} DEF Permanente (usou ${qtdToUse}x ${dadosPot.nome})! Total: ${p.buffs.def}/500` });
        }

        // Consome
        p.materiais[item] -= qtdToUse;
        if (p.materiais[item] <= 0) delete p.materiais[item];
        fs.writeJsonSync(playersPath, db);

        // Atualiza visual se estiver em combate
        if (p.combate && p.combate.ativo) {
            try {
                let c = p.combate;
                let localImg = c.isDungeonMob ? 'dungeon' : p.local;
                let buffer = await renderizarBatalha(p, c.inimigo, c.hpInimigo, c.maxHpInimigo, localImg, climaGlobal);
                await sock.sendMessage(from, { image: buffer, caption: `🧪 *ITEM USADO: ${dadosPot.nome}*` });
            } catch (e) {}
        }
        return true;
    }
    return false;
}

module.exports = { comandosAventura };
