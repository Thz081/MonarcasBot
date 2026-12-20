
// ==========================================
// 📚 DADOS DO RPG (ATUALIZADO V6.0)
// ==========================================
const CLASSES = {
    guerreiro: { hp: 160, mp: 30, atk: 12, def: 8, crit: 0.1, tipo: 'fisico', desc: "🛡️ Tank. Skills: Golpe Pesado, Golpe Duplo." },
    mago: { hp: 90, mp: 100, atk: 28, def: 3, crit: 0.2, tipo: 'magico', desc: "🔥 Dano. Skills: Ednalva, Meteoro." },
    ladino: { hp: 110, mp: 50, atk: 20, def: 4, crit: 0.4, tipo: 'destreza', desc: "🗡️ Crítico. Skills: Ataque Furtivo, Assassinato." },
    clerigo: { hp: 140, mp: 80, atk: 10, def: 6, crit: 0.1, tipo: 'magico', desc: "✨ Suporte. Skills: Luz Sagrada, Ressurreição." },
    necromante: { hp: 120, mp: 90, atk: 22, def: 4, crit: 0.15, tipo: 'magico', desc: "💀 Trevas. Skills: Drenar Vida, Apocalipse." },

    // Classes Evoluídas (Rebirth 1+)
    // Guerreiro
    paladino: { hp: 250, mp: 50, atk: 15, def: 15, crit: 0.1, tipo: 'fisico', desc: "🛡️🌟 Tank Divino. Defesa Absoluta e Escudos.", req_rebirth: 1, base: 'guerreiro', passiva_combate: { reducao_dano: 0.15 } },
    berserker: { hp: 160, mp: 30, atk: 35, def: 2, crit: 0.25, tipo: 'fisico', desc: "⚔️🌟 Dano Bruto. Fúria e Destruição.", req_rebirth: 1, base: 'guerreiro', passiva_combate: { dano_fisico: 0.15 } },
    // Mago
    arquimago: { hp: 110, mp: 150, atk: 40, def: 5, crit: 0.25, tipo: 'magico', desc: "🔥🌟 Dano em Área supremo.", req_rebirth: 1, base: 'mago', passiva_combate: { dano_magico: 0.15 } },
    ilusionista: { hp: 100, mp: 130, atk: 30, def: 5, crit: 0.15, tipo: 'magico', desc: "🌫️🌟 Esquiva e Controle Mental (Stun).", req_rebirth: 1, base: 'mago', passiva_combate: { reducao_dano: 0.10, dano_magico: 0.05 } },
    // Ladino
    assassino: { hp: 130, mp: 70, atk: 30, def: 6, crit: 0.5, tipo: 'destreza', desc: "🗡️🌟 Hit-Kill. Mestre dos Críticos.", req_rebirth: 1, base: 'ladino', passiva_combate: { chance_critica: 0.10 } },
    cacador: { hp: 140, mp: 60, atk: 25, def: 8, crit: 0.3, tipo: 'destreza', desc: "🏹🌟 Dano constante e seguro.", req_rebirth: 1, base: 'ladino', passiva_combate: { dano_fisico: 0.10, chance_critica: 0.05 } },
    // Clérigo
    sacerdote: { hp: 170, mp: 120, atk: 15, def: 10, crit: 0.15, tipo: 'magico', desc: "✨🌟 Cura absoluta e Suporte.", req_rebirth: 1, base: 'clerigo', passiva_combate: { cura_bonus: 0.20 } },
    inquisidor: { hp: 150, mp: 100, atk: 30, def: 8, crit: 0.2, tipo: 'magico', desc: "☀️🌟 Dano Sagrado e Punição.", req_rebirth: 1, base: 'clerigo', passiva_combate: { dano_magico: 0.15 } },
    // Necromante
    lich: { hp: 150, mp: 130, atk: 32, def: 6, crit: 0.2, tipo: 'magico', desc: "💀🌟 Imortalidade e Roubo de Vida.", req_rebirth: 1, base: 'necromante', passiva_combate: { roubo_vida: 0.05 } },
    lorde_ossos: { hp: 140, mp: 110, atk: 28, def: 10, crit: 0.1, tipo: 'magico', desc: "🦴🌟 Invocador e Absorção de Dano.", req_rebirth: 1, base: 'necromante', passiva_combate: { reducao_dano: 0.15 } },

    // === SECRETA ===
    princesa: { hp: 200, mp: 150, atk: 30, def: 10, crit: 0.2, tipo: 'magico', desc: "👑 Classe Secreta da Realeza", passiva_combate: { cura_bonus: 0.5, evasao: 0.2 } }
};

// 📖 --- SISTEMA DE SKILLS (GRIMÓRIO) ---
const SKILLS = {
    // === GUERREIRO ===
    'golpe_pesado': { nome: "Golpe Pesado", danoMult: 1.5, desc: "Ataque forte." },
    'golpe_duplo': { nome: "Golpe Duplo", danoMult: 2.2, desc: "Ataque rápido e duplo." },
    'grito_guerra': { nome: "Grito de Guerra", cura: 20, desc: "Recupera vida." },
    'quebra_escudo': { nome: "Quebra Escudo", danoMult: 2.8, desc: "Ignora parte da defesa." },
    'investida': { nome: "Investida", danoMult: 3.5, desc: "Avanço violento." },
    'berserk': { nome: "Berserk", danoMult: 4.0, desc: "Ataque brutal e arriscado." },

    // === MAGO ===
    'ednalva': { nome: "Ednalva", danoMult: 2.0, desc: "Dano massivo de fogo." },
    'escudo_mana': { nome: "Escudo de Mana", cura: 30, desc: "Recupera vida magica." },
    'raio_congelante': { nome: "Raio Congelante", danoMult: 2.5, desc: "Dano gélido." },
    'eletrocutar': { nome: "Eletrocutar", danoMult: 3.0, desc: "Dano elétrico em área." },
    'vendaval': { nome: "Vendaval", danoMult: 3.8, desc: "Ventos cortantes." },
    'meteoro': { nome: "Meteoro", danoMult: 5.0, desc: "Invoca uma rocha flamejante." },

    // === LADINO ===
    'ataque_furtivo': { nome: "Ataque Furtivo", danoMult: 1.8, desc: "Ataque nas sombras." },
    'veneno': { nome: "Lâmina Venenosa", danoMult: 1.2, desc: "Dano contínuo (Simulado)." },
    'ponto_vital': { nome: "Ponto Vital", danoMult: 2.5, desc: "Dano preciso no inimigo." },
    'bomba_fumaca': { nome: "Bomba de Fumaça", danoMult: 1.0, stun: 1, desc: "Cega o inimigo (1 turno sem atacar)." },
    'sangramento': { nome: "Sangramento", danoMult: 3.0, desc: "Cortes profundos." },
    'assassinato': { nome: "Assassinato", danoMult: 4.5, desc: "Golpe fatal." },

    // === CLÉRIGO ===
    'luz_sagrada': { nome: "Luz Sagrada", danoMult: 1.3, desc: "Queima o inimigo." },
    'curar_feridas': { nome: "Curar Feridas", cura: 50, desc: "Grande cura." },
    'punicao': { nome: "Punição Divina", danoMult: 2.0, desc: "Castiga o alvo." },
    'escudo_divino': { nome: "Escudo Divino", cura: 100, desc: "Cura massiva." },
    'purificacao': { nome: "Purificação", cura: 150, desc: "Remove penalidades (Cura extrema)." },
    'ressurreicao': { nome: "Ressurreição", cura: 300, desc: "Cura além dos limites." },

    // === PRINCESA (SECRETA) ===
    'abraco_da_morte': { nome: "🤗 Abraço da Morte", danoMult: 4.0, custo: 100, desc: "Aperto fatal!" },
    'beijo_hipnotizante': { nome: "💋 Beijo Hipnotizante", stun: 2, danoMult: 1.0, custo: 80, desc: "Atordoa por 2 turnos." },
    'ilusao': { nome: "✨ Ilusão", danoMult: 2.0, roubo: 0.5, custo: 90, desc: "Dano mágico e roubo de HP." },
    'chama_pito': { nome: "🐈 Chama o Pitó", danoMult: 6.0, custo: 150, desc: "Pitó ataca sem piedade." },

    // === NECROMANTE ===
    'drenar_vida': { nome: "Drenar Vida", danoMult: 1.0, roubo: 0.5, desc: "Rouba 50% do dano como vida." },
    'arise': { nome: "Arise", danoMult: 1.5, desc: "Ergam-se, servos das sombras." },
    'praga': { nome: "Praga", danoMult: 2.8, desc: "Doença corrosiva." },
    'explosao_morto': { nome: "Explosão de Mortos", danoMult: 3.5, desc: "Detona cadáveres." },
    'ceifar': { nome: "Ceifar", danoMult: 4.2, desc: "Corte de foice espiritual." },
    'apocalipse': { nome: "Apocalipse", danoMult: 5.5, desc: "Morte em massa." },

    // ===========================================
    // SKILLS DE CLASSES EVOLUÍDAS (REBIRTH 1+)
    // ===========================================

    // ARQUIMAGO
    'raio_arcano': { nome: "Raio Arcano", danoMult: 2.8, desc: "Disparo puro de mana." },
    'lanca_de_gelo': { nome: "Lança de Gelo", danoMult: 3.5, desc: "Perfura com gelo absoluto." },
    'tempestade_arcana': { nome: "Tempestade Arcana", danoMult: 4.5, desc: "Chuva de energia bruta." },
    'chamas_negras': { nome: "Chamas Negras", danoMult: 6.0, desc: "Fogo inextinguível." },
    'distorcao_espacial': { nome: "Distorção Espacial", danoMult: 8.0, desc: "Rasga o espaço." },
    'buraco_negro': { nome: "Buraco Negro", danoMult: 10.0, desc: "Aniquilação total." },

    // ILUSIONISTA
    'dardo_ilusorio': { nome: "Dardo Ilusório", danoMult: 2.5, desc: "Projétil irreal que fere a mente." },
    'confusao_mental': { nome: "Confusão Mental", danoMult: 2.0, stun: 1, desc: "Atordoa o inimigo levemente." },
    'ilusao_mental': { nome: "Ilusão Mental", danoMult: 4.0, stun: 2, desc: "Causa dano e atordoa o inimigo por 2 turnos." },
    'pesadelo': { nome: "Pesadelo", danoMult: 5.5, desc: "Materializa os piores medos." },
    'quebra_mente': { nome: "Quebra-Mente", danoMult: 7.5, desc: "Destrói a sanidade do alvo." },
    'controle_absoluto': { nome: "Controle Absoluto", danoMult: 10.0, stun: 3, desc: "Domínio total (3 turnos atordoado)." },

    // PALADINO
    'golpe_divino': { nome: "Golpe Divino", danoMult: 2.0, desc: "Corte com luz pura." },
    'bencao_luz': { nome: "Bênção da Luz", cura: 80, desc: "Cura divina." },
    'escudo_absoluto': { nome: "Escudo Absoluto", cura: 150, desc: "Recupera vida intensamente." },
    'impacto_sagrado': { nome: "Impacto Sagrado", danoMult: 4.5, desc: "Explosão de aura." },
    'aura_justica': { nome: "Aura da Justiça", danoMult: 6.5, desc: "Punição gloriosa." },
    'julgamento_final': { nome: "Julgamento Final", danoMult: 9.0, desc: "A espada do julgamento." },

    // BERSERKER
    'golpe_selvagem': { nome: "Golpe Selvagem", danoMult: 2.2, desc: "Ataque feroz." },
    'corte_brutal': { nome: "Corte Brutal", danoMult: 3.5, desc: "Dilacera a carne." },
    'furia_cega': { nome: "Fúria Cega", danoMult: 5.0, desc: "Ataque brutal imparável." },
    'massacre': { nome: "Massacre", danoMult: 7.0, desc: "Banho de sangue." },
    'terremoto': { nome: "Terremoto", danoMult: 9.0, desc: "Racha a terra." },
    'ira_de_tyr': { nome: "Ira de Tyr", danoMult: 12.0, desc: "A fúria de um deus da guerra." },

    // ASSASSINO
    'corte_sombrio': { nome: "Corte Sombrio", danoMult: 2.5, desc: "Ataque veloz e letal." },
    'dardo_letal': { nome: "Dardo Letal", danoMult: 3.5, desc: "Tiro venenoso preciso." },
    'danca_das_sombras': { nome: "Dança das Sombras", danoMult: 5.0, desc: "Série de cortes ocultos." },
    'passo_fantasma': { nome: "Passo Fantasma", danoMult: 7.0, desc: "Ataque invisível." },
    'marca_da_morte': { nome: "Marca da Morte", danoMult: 9.0, desc: "Sentença fatal." },
    'eclipse_letal': { nome: "Eclipse Letal", danoMult: 12.0, desc: "A escuridão que devora a luz." },

    // CAÇADOR
    'tiro_preciso': { nome: "Tiro Preciso", danoMult: 2.2, desc: "Flecha certeira." },
    'armadilha': { nome: "Armadilha", danoMult: 1.5, stun: 1, desc: "Prende o alvo por 1 turno." },
    'chuva_flechas': { nome: "Chuva de Flechas", danoMult: 4.0, desc: "Dispara múltiplas flechas." },
    'flecha_explosiva': { nome: "Flecha Explosiva", danoMult: 6.5, desc: "Impacto devastador." },
    'marca_cacador': { nome: "Marca do Caçador", danoMult: 8.5, desc: "Foco total na presa." },
    'disparo_dragao': { nome: "Disparo do Dragão", danoMult: 11.0, desc: "Flecha que ruge como um dragão." },

    // SACERDOTE
    'fogo_celeste': { nome: "Fogo Celeste", danoMult: 1.8, desc: "Chamas do paraíso." },
    'cura_rapida': { nome: "Cura Rápida", cura: 80, desc: "Cura leve." },
    'aura_purificadora': { nome: "Aura Purificadora", cura: 200, desc: "Cura divina colossal." },
    'esplendor': { nome: "Esplendor", danoMult: 4.5, desc: "Luz cegante." },
    'bencao_dos_deuses': { nome: "Bênção dos Deuses", cura: 500, desc: "Cura em larga escala." },
    'milagre_divino': { nome: "Milagre Divino", cura: 9999, desc: "Cura absoluta." },

    // INQUISIDOR
    'chama_sagrada': { nome: "Chama Sagrada", danoMult: 2.5, desc: "Fogo punitivo." },
    'penitencia': { nome: "Penitência", danoMult: 3.5, desc: "Castiga hereges." },
    'cruzada_fogo': { nome: "Cruzada de Fogo", danoMult: 5.0, desc: "Avanço implacável." },
    'luz_julgadora': { nome: "Luz Julgadora", danoMult: 6.5, desc: "Feixe de destruição divina." },
    'marca_herege': { nome: "Marca do Herege", danoMult: 8.5, desc: "Maldição luminosa." },
    'purgatorio': { nome: "Purgatório", danoMult: 11.0, desc: "Fogo do inferno purificado." },

    // LICH
    'sifao_almas': { nome: "Sifão de Almas", danoMult: 2.5, roubo: 0.5, desc: "Rouba essência." },
    'toque_morbido': { nome: "Toque Mórbido", danoMult: 3.5, desc: "Necrose instantânea." },
    'toque_da_morte': { nome: "Toque da Morte", danoMult: 4.5, roubo: 0.8, desc: "Dano extremo e roubo de vida." },
    'nevoa_putrida': { nome: "Névoa Pútrida", danoMult: 6.5, desc: "Nuvem de morte." },
    'lanca_de_ossos_negra': { nome: "Lança de Ossos Negra", danoMult: 8.5, desc: "Projétil letal obscuro." },
    'imortalidade': { nome: "Imortalidade", danoMult: 10.0, roubo: 1.0, desc: "Rouba vida equivalente ao dano absurdo." },

    // LORDE DOS OSSOS
    'espeto_de_osso': { nome: "Espeto de Osso", danoMult: 2.5, desc: "Lança macabra." },
    'barreira_ossea': { nome: "Barreira Óssea", cura: 80, desc: "Cura/Mitiga dano." },
    'exercito_ossos': { nome: "Exército de Ossos", danoMult: 4.5, cura: 50, desc: "Dano massivo e pequena cura." },
    'prisao_esqueletica': { nome: "Prisão Esquelética", danoMult: 6.0, stun: 1, desc: "Prende o inimigo com ossos." },
    'golem_de_carne': { nome: "Golem de Carne", danoMult: 8.0, desc: "Aberraçao grotesca ataca." },
    'cemiterio_maldito': { nome: "Cemitério Maldito", danoMult: 11.0, desc: "O chão consome os vivos." },

    // Antigas legadas que não entram na árvore nova, para não quebrar personagens antigos:
    'corte_dimensional': { nome: "Corte Dimensional", danoMult: 6.0, desc: "Rasga o espaço-tempo." },
    'deus_da_guerra': { nome: "Deus da Guerra", danoMult: 10.0, roubo: 0.2, desc: "A fúria de Ares." },
    'onipotencia': { nome: "Onipotência", danoMult: 12.0, roubo: 0.3, desc: "A magia suprema." },
    'fantasma': { nome: "Corte Fantasma", danoMult: 6.5, desc: "Ataque indetectável." },
    'executor': { nome: "O Executor", danoMult: 11.0, desc: "Elimina instantaneamente." },
    'arcanjo': { nome: "Forma de Arcanjo", danoMult: 4.0, cura: 150, desc: "Dano + Cura simultânea." },
    'milagre': { nome: "Milagre Divino", cura: 9999, desc: "Cura absoluta." },
    'forma_lich': { nome: "Forma Lich", danoMult: 6.0, roubo: 0.8, desc: "Dano extremo + 80% Lifesteal." },
    'morte_subita': { nome: "Morte Súbita", danoMult: 10.0, roubo: 1.0, desc: "Ceifa a alma do inimigo." }
};

// 👇 SÓ 1 SKILL INICIAL (A outra compra no Lvl 5)
const CLASS_SKILLS = {
    // Classes Base (Level 1 skill)
    'guerreiro': ['golpe_pesado'],
    'mago': ['ednalva'],
    'ladino': ['ataque_furtivo'],
    'clerigo': ['luz_sagrada'],
    'necromante': ['drenar_vida'],

    // Evoluções (Level 1 skill - NÃO herda a skill base mais)
    'paladino': ['golpe_divino'],
    'berserker': ['golpe_selvagem'],
    'arquimago': ['raio_arcano'],
    'ilusionista': ['dardo_ilusorio'],
    'assassino': ['corte_sombrio'],
    'cacador': ['tiro_preciso'],
    'sacerdote': ['fogo_celeste'],
    'inquisidor': ['chama_sagrada'],
    'lich': ['sifao_almas'],
    'lorde_ossos': ['espeto_de_osso']
};

const LOCAIS = {
    floresta: { nivel: 1, nome: "🌲 Floresta Slime", mobs: ['slime', 'slime', 'slime', 'slime', 'lobo', 'lobo', 'lobo', 'goblin', 'goblin', 'rei_goblin'], bosses: ['rei_goblin'] },
    caverna: { nivel: 10, nome: "🪨 Caverna Escura", mobs: ['morcego', 'morcego', 'morcego', 'morcego', 'esqueleto', 'esqueleto', 'esqueleto', 'troll', 'troll', 'troll_anciao'], bosses: ['troll_anciao'] },
    vulcao: { nivel: 25, nome: "🌋 Vulcão Ativo", mobs: ['elemental', 'elemental', 'elemental', 'elemental', 'golem', 'golem', 'golem', 'dragao_bebe', 'dragao_bebe', 'fenix'], bosses: ['fenix'] },
    abismo: { nivel: 50, nome: "🌌 O Abismo", mobs: [...Array(60).fill('demonio'), ...Array(30).fill('sombra'), ...Array(5).fill('rei_lich'), ...Array(5).fill('deus_caido')], bosses: ['rei_lich', 'deus_caido'] }
};



const CLIMAS = {
    'ensolarado': { nome: "☀️ Ensolarado", buff: "Geral", desc: "Clima agradável." },
    'chuva': { nome: "🌧️ Chuva Torrencial", buff: "Magia", desc: "+20% Dano Mágico (Água condutora)" },
    'calor': { nome: "🔥 Calor Escaldante", buff: "Fisico", desc: "+15% Dano Físico (Músculos aquecidos)" },
    'neblina': { nome: "🌫️ Neblina Densa", buff: "Esquiva", desc: "+20% Chance de Esquiva" }
};


const MOBS = {
    // Floresta
    slime: { hp: 45, atk: 5, xp: 25, gold: 15, drop: { item: 'gosma', chance: 0.5 } },
    lobo: { hp: 75, atk: 12, xp: 45, gold: 30, drop: { item: 'pele', chance: 0.4 } },
    goblin: { hp: 110, atk: 16, xp: 65, gold: 45, drop: { item: 'adaga_quebrada', chance: 0.3 } },
    rei_goblin: { hp: 500, atk: 40, xp: 500, gold: 300, drop: { item: 'coroa_goblin', chance: 1.0 } }, // BOSS

    // Caverna
    morcego: { hp: 160, atk: 22, xp: 110, gold: 70, drop: { item: 'asa_morcego', chance: 0.4 } },
    esqueleto: { hp: 260, atk: 32, xp: 190, gold: 100, drop: { item: 'osso', chance: 0.3 } },
    troll: { hp: 450, atk: 55, xp: 320, gold: 160, drop: { item: 'couro_troll', chance: 0.2 } },
    troll_anciao: { hp: 1200, atk: 90, xp: 1000, gold: 800, drop: { item: 'massueira', chance: 0.5 } }, // BOSS

    // Vulcão
    elemental: { hp: 650, atk: 75, xp: 550, gold: 320, drop: { item: 'brasa', chance: 0.3 } },
    golem: { hp: 1100, atk: 45, xp: 750, gold: 550, drop: { item: 'pedra_magica', chance: 0.2 } },
    dragao_bebe: { hp: 1600, atk: 110, xp: 1300, gold: 1100, drop: { item: 'escama', chance: 0.1 } },
    fenix: { hp: 5000, atk: 200, xp: 5000, gold: 3000, drop: { item: 'pena_eterna', chance: 0.1 } }, // BOSS

    // Abismo
    demonio: { hp: 3200, atk: 160, xp: 2600, gold: 2200, drop: { item: 'chifre', chance: 0.1 } },
    sombra: { hp: 2800, atk: 220, xp: 3200, gold: 2700, drop: { item: 'essencia_sombra', chance: 0.1 } },
    rei_lich: { hp: 12000, atk: 450, xp: 12000, gold: 12000, drop: { item: 'coroa_maldita', chance: 0.05 } },
    deus_caido: { hp: 50000, atk: 999, xp: 99999, gold: 99999, drop: { item: 'onipotencia', chance: 0.01 } }, // BOSS FINAL <--- FALTAVA ESSA VÍRGULA AQUI!

    // Impossível
    dragao_primordial: { hp: 250000, atk: 5000, xp: 500000, gold: 500000, drop: { item: 'escama_divina', chance: 1.0 } }
};


// 🛡️ --- CONFIGURAÇÃO DE GUILDAS ---
const GUILDA_CONFIG = {
    custoCriacao: 5000, // Custa 5k para fundar
    xpLimits: {         // 🚫 ANTI-CHEAT DE XP
        1: 100,        // Quests Nvl 1: Máx 100 XP
        5: 500,
        10: 1500,
        20: 3000,
        50: 10000,
        100: 50000
    }
};

// 📜 --- SISTEMA DE QUESTS V1.0 ---
const QUESTS_DATA = {
    // 📅 DIÁRIAS (Reseta todo dia - Lógica futura)
    'diaria_slime': { nome: "🧹 Limpeza Diária", tipo: 'diaria', alvo: 'slime', qtd: 10, premio: 200, xp: 100, desc: "Matar 10 Slimes." },
    'diaria_madeira': { nome: "🪓 Lenhador do Dia", tipo: 'diaria', alvo: 'coleta_madeira', qtd: 5, premio: 150, xp: 50, desc: "Lenhar 5 vezes." },

    // 📖 HISTÓRIA (Progressão)
    'historia_1': { nome: "1️⃣ O Início da Jornada", tipo: 'historia', alvo: 'lobo', qtd: 5, premio: 500, xp: 300, req: 1, desc: "Prove seu valor matando 5 Lobos." },
    'historia_2': { nome: "2️⃣ O Rei dos Goblins", tipo: 'historia', alvo: 'rei_goblin', qtd: 1, premio: 2000, xp: 1000, req: 5, desc: "Derrote o Rei Goblin (Nvl 5+)." },
    'historia_3': { nome: "3️⃣ Ameaça Sombria", tipo: 'historia', alvo: 'esqueleto', qtd: 5, premio: 5000, xp: 2500, req: 10, desc: "Derrote 5 Esqueletos na caverna (Nvl 10+)." },
    'historia_4': { nome: "4️⃣ O Terror da Caverna", tipo: 'historia', alvo: 'troll_anciao', qtd: 1, premio: 10000, xp: 5000, req: 15, desc: "Derrote o Troll Ancião (Nvl 15+)." },
    'historia_5': { nome: "5️⃣ O Despertar do Vulcão", tipo: 'historia', alvo: 'golem', qtd: 5, premio: 15000, xp: 8000, req: 25, desc: "Derrote 5 Golems (Nvl 25+)." },
    'historia_6': { nome: "6️⃣ A Fênix Renascida", tipo: 'historia', alvo: 'fenix', qtd: 1, premio: 25000, xp: 15000, req: 30, desc: "Derrote a Fênix no Vulcão (Nvl 30+)." },
    'historia_7': { nome: "7️⃣ Nas Profundezas", tipo: 'historia', alvo: 'demonio', qtd: 5, premio: 40000, xp: 200000, req: 50, desc: "Derrote 5 Demônios no Abismo (Nvl 50+)." },
    'historia_8': { nome: "8️⃣ Sombras do Abismo", tipo: 'historia', alvo: 'sombra', qtd: 2, premio: 80000, xp: 500000, req: 75, desc: "Derrote 2 Sombras no Abismo (Nvl 75+)." },
    'historia_9': { nome: "9️⃣ O Monarca Caído", tipo: 'historia', alvo: 'rei_lich', qtd: 1, premio: 150000, xp: 800000, req: 90, desc: "Derrote o Rei Lich (Nvl 90+)." },
    'historia_10': { nome: "🔟 O Confronto Final", tipo: 'historia', alvo: 'deus_caido', qtd: 1, premio: 500000, xp: 1500000, req: 100, desc: "Derrote o Deus Caído (Nvl 100+)." },

    // 🏹 CAÇADAS (Opcionais - Preferência do Jogador)
    'cacada_slime': { nome: "🟢 Caça aos Slimes", tipo: 'cacada', alvo: 'slime', qtd: 10, premio: 300, xp: 150, req: 1, desc: "Limpe 10 Slimes da Floresta." },
    'cacada_lobo': { nome: "🐺 Caça aos Lobos", tipo: 'cacada', alvo: 'lobo', qtd: 10, premio: 500, xp: 250, req: 1, desc: "Cace 10 Lobos na Floresta." },
    'cacada_goblin': { nome: "👺 Caça aos Goblins", tipo: 'cacada', alvo: 'goblin', qtd: 10, premio: 800, xp: 400, req: 1, desc: "Derrote 10 Goblins na Floresta." },
    'cacada_rei_goblin': { nome: "👑 Caça ao Rei Goblin", tipo: 'cacada', alvo: 'rei_goblin', qtd: 1, premio: 1500, xp: 750, req: 5, desc: "Elimine 1 Rei Goblin na Floresta." },

    'cacada_morcego': { nome: "🦇 Caça aos Morcegos", tipo: 'cacada', alvo: 'morcego', qtd: 10, premio: 1200, xp: 600, req: 10, desc: "Derrote 10 Morcegos na Caverna." },
    'cacada_esqueleto': { nome: "💀 Caça aos Esqueletos", tipo: 'cacada', alvo: 'esqueleto', qtd: 10, premio: 1500, xp: 800, req: 10, desc: "Destrua 10 Esqueletos na Caverna." },
    'cacada_troll': { nome: "👹 Caça aos Trolls", tipo: 'cacada', alvo: 'troll', qtd: 10, premio: 2000, xp: 1000, req: 10, desc: "Abata 10 Trolls na Caverna." },
    'cacada_troll_anciao': { nome: "🗿 Caça ao Troll Ancião", tipo: 'cacada', alvo: 'troll_anciao', qtd: 1, premio: 3000, xp: 1500, req: 15, desc: "Derrote 1 Troll Ancião na Caverna." },

    'cacada_elemental': { nome: "🔥 Caça aos Elementais", tipo: 'cacada', alvo: 'elemental', qtd: 10, premio: 3500, xp: 1800, req: 25, desc: "Derrote 10 Elementais no Vulcão." },
    'cacada_golem': { nome: "🪨 Caça aos Golems", tipo: 'cacada', alvo: 'golem', qtd: 10, premio: 4500, xp: 2200, req: 25, desc: "Destrua 10 Golems no Vulcão." },
    'cacada_dragao_bebe': { nome: "🐉 Caça aos Dragões Bebês", tipo: 'cacada', alvo: 'dragao_bebe', qtd: 10, premio: 6000, xp: 3000, req: 25, desc: "Cace 10 Dragões Bebês no Vulcão." },
    'cacada_fenix': { nome: "🦅 Caça à Fênix", tipo: 'cacada', alvo: 'fenix', qtd: 1, premio: 10000, xp: 5000, req: 30, desc: "Derrote 1 Fênix no Vulcão." },

    'cacada_demonio': { nome: "👿 Caça aos Demônios", tipo: 'cacada', alvo: 'demonio', qtd: 10, premio: 15000, xp: 10000, req: 50, desc: "Extermine 10 Demônios no Abismo." },
    'cacada_sombra': { nome: "🌑 Caça às Sombras", tipo: 'cacada', alvo: 'sombra', qtd: 10, premio: 20000, xp: 15000, req: 75, desc: "Disperse 10 Sombras no Abismo." },
    'cacada_rei_lich': { nome: "🧟‍♂️ Caça ao Rei Lich", tipo: 'cacada', alvo: 'rei_lich', qtd: 1, premio: 50000, xp: 50000, req: 90, desc: "Derrote 1 Rei Lich no Abismo." },
    'cacada_deus_caido': { nome: "🌌 Caça ao Deus Caído", tipo: 'cacada', alvo: 'deus_caido', qtd: 1, premio: 100000, xp: 100000, req: 100, desc: "Derrote 1 Deus Caído no Abismo." }
};

// 🐾 NOVO: DADOS DOS PETS
const PETS_DATA = {
    'ovo_comum': { nome: "🥚 Ovo Comum", custo: 1000, chance: { 'lobo_bebe': 50, 'slime_pet': 50 } },
    'ovo_raro': { nome: "🌟 Ovo Raro", custo: 5000, chance: { 'golem_mini': 60, 'fenix_bebe': 40 } },

    // Lista de Pets e Bônus
    'lobo_bebe': { nome: "🐺 Lobo Bebê", tipo: 'atk', bonus: 15, desc: "Aumenta seu Dano (+15)" },
    'slime_pet': { nome: "🟢 Slime Doméstico", tipo: 'hp', bonus: 100, desc: "Aumenta sua Vida (+100)" },
    'golem_mini': { nome: "🗿 Mini Golem", tipo: 'def', bonus: 20, desc: "Aumenta sua Defesa (+20)" },
    'fenix_bebe': { nome: "🔥 Fênix Bebê", tipo: 'mp', bonus: 100, desc: "Aumenta sua Mana (+100)" }
};

const DUNGEON_DATA = {
    'facil': { nivel: 5, salas: 5, chave: 'chave_facil', drop: 'caixa_incomum', boss: 'rei_goblin', desc: "🟢 Fácil (Nvl 5+)" },
    'normal': { nivel: 20, salas: 8, chave: 'chave_normal', drop: 'caixa_rara', boss: 'troll_anciao', desc: "🟡 Normal (Nvl 20+)" },
    'dificil': { nivel: 50, salas: 12, chave: 'chave_dificil', drop: 'caixa_epica', boss: 'fenix', desc: "🔴 Difícil (Nvl 50+)" },
    'insana': { nivel: 80, salas: 15, chave: 'chave_insana', drop: 'caixa_lendaria', boss: 'rei_lich', desc: "🟣 Insana (Nvl 80+)" },
    'infernal': { nivel: 100, salas: 20, chave: 'chave_infernal', drop: 'caixa_mitica', boss: 'deus_caido', desc: "⚫ Infernal (Nvl 100+)" },
    'impossivel': {
        nivel: 150, salas: 30, chave: 'chave_divina', drop: 'caixa_secreta', boss: 'dragao_primordial', desc: " ??? (Nvl 150+)"
    },
};

const RECEITAS = {
    // Armas Básicas
    espada_aco: { nome: "⚔️ Espada de Aço", atk: 30, def: 0, tipo: 'fisico', req: { ferro: 10, pele: 5 } },
    cajado_magico: { nome: "🪄 Cajado Mágico", atk: 40, def: 0, tipo: 'magico', req: { madeira: 10, pedra_magica: 2 } },

    // Novas Armas de Classe
    foice_das_almas: { nome: "💀 Foice das Almas", atk: 38, def: 5, tipo: 'magico', req: { ferro: 5, osso: 15, essencia_sombra: 2 } },
    adaga_assassina: { nome: "🗡️ Adaga Assassina", atk: 35, def: 2, tipo: 'fisico', req: { adaga_quebrada: 1, ferro: 5, ouro: 2 } },
    grimorio_almas: { nome: "📖 Grimório das Almas", atk: 120, def: 30, tipo: 'magico', req: { osso: 30, essencia_sombra: 5, ouro: 2 } },

    // Armaduras
    armadura_os: { nome: "🛡️ Armadura de Osso", atk: 0, def: 60, tipo: 'defesa', req: { osso: 20, pele: 10 } },
    capa_sombra: { nome: "🌑 Capa das Sombras", atk: 15, def: 35, tipo: 'hibrido', req: { essencia_sombra: 5, pele: 10 } },

    // Lendárias (Fim de Jogo)
    matadora: { nome: "🐉 Matadora de Dragões", atk: 250, def: 60, tipo: 'fisico', req: { ferro: 50, escama: 10, diamante: 5 } },
    cetro_vazio: { nome: "🌌 Cetro do Vazio", atk: 250, def: 60, tipo: 'magico', req: { osso: 50, essencia_sombra: 10, diamante: 5 } },

    // Chaves de Dungeon
    chave_facil: { nome: "🗝️ Chave Fácil", req: { ferro: 5, madeira: 5 }, tipo: 'chave' },
    chave_normal: { nome: "🗝️ Chave Normal", req: { ferro: 10, ouro: 2, gosma: 5 }, tipo: 'chave' },
    chave_dificil: { nome: "🗝️ Chave Difícil", req: { ouro: 10, osso: 10, essencia_sombra: 1 }, tipo: 'chave' },
    chave_insana: { nome: "🗝️ Chave Insana", req: { ouro: 50, diamante: 1, chifre: 2 }, tipo: 'chave' },

    // AQUI ESTAVA O ERRO! FALTAVA A VÍRGULA NO FINAL DESSA LINHA 👇
    chave_infernal: { nome: "🗝️ Chave Infernal", req: { diamante: 5, coroa_maldita: 1, onipotencia: 1 }, tipo: 'chave' },

    // Agora a Chave Divina funciona
    chave_divina: { nome: "🗝️ Chave do Caos", req: { onipotencia: 1, essencia_sombra: 10, ouro: 100000 }, tipo: 'chave' },

    // 🧪 ALQUIMIA
    frasco: { nome: "🧪 Frasco de Vidro", req: { areia: 3 }, tipo: 'material' }
};

// Itens que podem ser vendidos no NPC
const PRECOS = {
    'gosma': 5, 'pele': 10, 'adaga_quebrada': 15, 'osso': 20,
    'peixe': 10, 'peixe_raro': 50, // Peixes
    'madeira': 2, 'ferro': 5, 'ouro': 10 // Recursos
};

// 🎁 --- SISTEMA DE ITENS & DROPS V6.0 (POR CLASSE) ---
const LOOT_ITEMS = {
    // --- GUERREIRO (Foco: ATK + DEF) ---
    'espada_velha': { nome: "Espada Enferrujada", tipo: 'comum', classe: 'guerreiro', atk: 15, def: 5, hp: 0 },
    'espada_aco': { nome: "Espada de Aço", tipo: 'incomum', classe: 'guerreiro', atk: 30, def: 10, hp: 0 },
    'machado_duplo': { nome: "🪓 Machado Duplo", tipo: 'raro', classe: 'guerreiro', atk: 60, def: 15, hp: 0 },
    'escudo_titam': { nome: "🛡️ Escudo de Titânio", tipo: 'epica', classe: 'guerreiro', atk: 40, def: 100, hp: 200, desc: "Defesa impenetrável." },
    'matadora': { nome: "🐉 Matadora de Dragões", tipo: 'lendaria', classe: 'guerreiro', atk: 400, def: 100, hp: 100, desc: "Lâmina banhada em sangue de dragão." },
    'mjolnir': { nome: "⚡ Mjölnir", tipo: 'secreta', classe: 'guerreiro', atk: 2500, def: 500, hp: 1000, desc: "O martelo do Deus do Trovão." },

    // --- MAGO (Foco: INT Explosiva) ---
    'varinha_madeira': { nome: "Varinha de Graveto", tipo: 'comum', classe: 'mago', atk: 20, def: 0, hp: 0 },
    'cajado_cristal': { nome: "Cajado de Cristal", tipo: 'incomum', classe: 'mago', atk: 45, def: 5, hp: 0 },
    'tomo_fogo': { nome: "🔥 Tomo do Fogo", tipo: 'raro', classe: 'mago', atk: 80, def: 10, hp: 0 },
    'cetro_arcano': { nome: "🔮 Cetro Arcano", tipo: 'epica', classe: 'mago', atk: 180, def: 20, hp: 50, desc: "Amplifica magia pura." },
    'cajado_vazio': { nome: "🌌 Cajado do Vazio", tipo: 'lendaria', classe: 'mago', atk: 500, def: 50, hp: 100, desc: "Consome a luz ao redor." },
    'excalibur_mag': { nome: "🗡️ Excalibur Mágica", tipo: 'secreta', classe: 'mago', atk: 2200, def: 300, hp: 800, desc: "A espada lendária em versão etérea." },

    // --- LADINO (Foco: Crítico e Dano Puro) ---
    'faca_pao': { nome: "Faca de Pão", tipo: 'comum', classe: 'ladino', atk: 18, def: 0, hp: 0 },
    'adaga_bronze': { nome: "Adaga de Bronze", tipo: 'incomum', classe: 'ladino', atk: 40, def: 5, hp: 0 },
    'katars': { nome: "⚔️ Katars Ágeis", tipo: 'raro', classe: 'ladino', atk: 70, def: 10, hp: 0 },
    'laminas_sombra': { nome: "🌑 Lâminas da Sombra", tipo: 'epica', classe: 'ladino', atk: 160, def: 20, hp: 0, desc: "Ataques silenciosos." },
    'arco_elfico': { nome: "🏹 Arco Élfico", tipo: 'lendaria', classe: 'ladino', atk: 450, def: 50, hp: 50, desc: "Nunca erra o alvo (Crítico++)." },
    'adaga_tempo': { nome: "⏳ Adaga do Tempo", tipo: 'secreta', classe: 'ladino', atk: 2300, def: 100, hp: 500, desc: "Corta o próprio tecido da realidade." },

    // --- CLÉRIGO (Foco: HP e Cura Ampliada) ---
    'cruz_madeira': { nome: "Cruz de Madeira", tipo: 'comum', classe: 'clerigo', atk: 10, def: 10, hp: 20 },
    'martelo_ferro': { nome: "Martelo de Ferro", tipo: 'incomum', classe: 'clerigo', atk: 30, def: 20, hp: 50 },
    'livro_luz': { nome: "📖 Livro da Luz", tipo: 'raro', classe: 'clerigo', atk: 50, def: 30, hp: 100 },
    'bencao_divina': { nome: "✨ Benção Divina", tipo: 'epica', classe: 'clerigo', atk: 100, def: 100, hp: 300, desc: "Aumenta muito a sobrevivência." },
    'baculo_vida': { nome: "🌿 Báculo da Vida", tipo: 'lendaria', classe: 'clerigo', atk: 300, def: 200, hp: 1000, desc: "Amplifica todas as curas." },
    'aegis': { nome: "🛡️ Aegis Suprema", tipo: 'secreta', classe: 'clerigo', atk: 500, def: 2000, hp: 5000, desc: "A defesa absoluta dos Deuses." },

    // --- NECROMANTE (Foco: Roubo de Vida e Dano Mágico) ---
    'osso_afiado': { nome: "Osso Afiado", tipo: 'comum', classe: 'necromante', atk: 18, def: 5, hp: 10 },
    'foice_ferro': { nome: "Foice de Ferro", tipo: 'incomum', classe: 'necromante', atk: 42, def: 5, hp: 20 },
    'cranio_maldito': { nome: "💀 Crânio Maldito", tipo: 'raro', classe: 'necromante', atk: 75, def: 10, hp: 50 },
    'foice_sangue': { nome: "🩸 Foice de Sangue", tipo: 'epica', classe: 'necromante', atk: 170, def: 20, hp: 100, desc: "Amplifica o Roubo de Vida." },
    'manto_lich': { nome: "🧟 Manto do Lich", tipo: 'lendaria', classe: 'necromante', atk: 400, def: 100, hp: 500, desc: "Aura de morte." },
    'foice_morte': { nome: "☠️ A Ceifadora", tipo: 'secreta', classe: 'necromante', atk: 2400, def: 100, hp: 800, desc: "A própria arma da Dona Morte." },

    // --- CHEFES MÍTICOS (Podem cair na Caixa Mítica para Classes Específicas) ---
    'tridente': { nome: "🔱 Tridente Real", tipo: 'mitica', classe: 'guerreiro', atk: 800, def: 200, hp: 500, desc: "Arma do Rei dos Mares." },
    'cajado_fogo': { nome: "🔥 Cajado Infernal", tipo: 'mitica', classe: 'mago', atk: 900, def: 50, hp: 100, desc: "Poder do Vulcão." },
    'shuriken_vento': { nome: "💨 Shuriken de Vento", tipo: 'mitica', classe: 'ladino', atk: 950, def: 20, hp: 100, desc: "Rápida como um furacão." },
    'calice_sagrado': { nome: "⭐ Cálice Sagrado", tipo: 'mitica', classe: 'clerigo', atk: 400, def: 300, hp: 800, desc: "Transborda energia divina, curando os aliados." },
    'orbe_almas': { nome: "🔮 Orbe das Almas", tipo: 'mitica', classe: 'necromante', atk: 850, def: 100, hp: 300, desc: "Aprisiona o sofrimento eterno dos mortos." }
};

// 🧪 --- DADOS DE ALQUIMIA ---
const HERBS = {
    'erva_vida': { nome: "🌿 Erva da Vida", desc: "Usada para curar." },
    'erva_mana': { nome: "🔵 Lótus Azul", desc: "Concentra magia." },
    'raiz_pedra': { nome: "🪨 Raiz de Pedra", desc: "Endurece a pele." },
    'flor_fogo': { nome: "🔥 Flor de Fogo", desc: "Esquenta o sangue." }
};

const POCOES = {
    // Novas poções de Batalha (Porcentagem e Buffs)
    'pocao_cura_menor': { nome: "Poção de Cura Menor", cura_percent: 0.2, custo: 5000, desc: "Restaura 20% do HP Máximo." },
    'pocao_cura_media': { nome: "Poção de Cura Média", cura_percent: 0.5, custo: 10000, desc: "Restaura 50% do HP Máximo." },
    'pocao_cura_maior': { nome: "Poção de Cura Maior", cura_percent: 1.0, custo: 15000, desc: "Restaura 100% do HP Máximo." },
    'pocao_forca': { nome: "Poção de Força", buff_atk: 0.2, custo: 15000, desc: "Aumenta o Dano em +20% na batalha." },
    'pocao_resistencia': { nome: "Poção de Resistência", buff_def: 0.2, custo: 15000, desc: "Aumenta a Defesa em +20% na batalha." },
    'pocao_mana': { nome: "Poção de Mana", cura_mp_percent: 0.5, custo: 2000, desc: "Restaura 50% do MP Máximo." },

    // Poções de Alquimia / Antigas
    'pocao_hp_grande': { nome: "❤️ Poção Grande de Vida", desc: "Recupera 500 HP.", req: { erva_vida: 5, frasco: 1 }, efeito: 'hp', valor: 500 },
    'pocao_mp_grande': { nome: "💧 Poção Grande de Mana", desc: "Recupera 200 MP.", req: { erva_mana: 5, frasco: 1 }, efeito: 'mp', valor: 200 },
    'pocao_xp': { nome: "✨ Poção de XP (2x)", desc: "Dobra a XP ganha por 5 minutos.", custo: 15000, efeito: 'xp_boost', valor: 2 },
    'pocao_xp_3x': { nome: "🌟 Poção de XP (3x)", desc: "Triplica a XP ganha por 5 minutos.", custo: 150000, efeito: 'xp_boost', valor: 3 },
    'pocao_sorte_2x': { nome: "🍀 Poção de Sorte (2x)", desc: "Dobra a chance de qualquer drop em batalhas por 5 minutos.", custo: 15000, efeito: 'sorte_boost', valor: 2 },
    'elixir_forca': { nome: "⚔️ Elixir da Fúria", desc: "+50 ATK permanente (Max 10 usos).", req: { flor_fogo: 10, erva_vida: 2, frasco: 1 }, efeito: 'atk_perm', valor: 50 },
    'elixir_defesa': { nome: "🛡️ Elixir de Ferro", desc: "+50 DEF permanente (Max 10 usos).", req: { raiz_pedra: 10, erva_vida: 2, frasco: 1 }, efeito: 'def_perm', valor: 50 },
    'oleo_esquiva': { nome: "💨 Óleo de Enguia", desc: "Foge da batalha (100% chance).", req: { gosma: 10, frasco: 1 }, efeito: 'fugir', valor: 1 }
};
// Nota: Adicione 'frasco' no NPC de Venda ou drop, ou crie receita de vidro.
// Para facilitar, vamos assumir que 'frasco' custa 50g na loja.

// 🎨 --- BANCO DE IMAGENS (SPRITES) ---
const SPRITES = {
    // 🌍 FUNDOS (Cenários)
    fundo: {
        'floresta': "floresta.png",
        'caverna': "caverna.png",
        'vulcao': "vulcao.png",
        'abismo': "abismo.png",
        'padrao': "https://i.imgur.com/N8UKYjT.jpeg",
    },

    // 👤 CLASSES (Seu Personagem - Lado Esquerdo)
    // Dica: Imagens PNG com fundo transparente
    classe: {
        'guerreiro': "guerreiro.png",
        'mago': "mago.png",
        'ladino': "ladino.png",
        'clerigo': "clerigo.png",
        'necromante': "necromante.png",
        'lorde_ossos': "lordedosossos.png",
        'lich': "lich.png",
        'princesa': "princesa.png",
        'padrao': "https://i.imgur.com/386aNuO.png"
    },

    // 👾 MONSTROS (Inimigos - Lado Direito)
    // Dica: Imagens PNG com fundo transparente
    mob: {
        // --- FLORESTA ---
        'slime': "slime.png",
        'lobo': "lobo.png",
        'goblin': "goblin.png",
        'rei_goblin': "rei_goblin.png",

        // --- CAVERNA ---
        'morcego': "morcego.png",
        'esqueleto': "esqueleto.png",
        'troll': "troll.png",
        'troll_anciao': "troll_anciao.png",

        // --- VULCÃO ---
        'elemental': "elemental.png",
        'golem': "golem.png",
        'dragao_bebe': "dragao_bebe.png",
        'fenix': "fenix.png",

        // --- ABISMO ---
        'demonio': "demonio.png",
        'sombra': "sombra.png",
        'rei_lich': "rei_lich.png",
        'deus_caido': "deus_caido.png",

        // --- IMPOSSÍVEL ---
        'dragao_primordial': "dragao_primordial.png",

        // --- EXTRAS/GENÉRICO ---
        'padrao': "padrao.png"
    }
};


// 🌳 ÁRVORE DE TREINO (SKILL TREE) - Lvl 5 ao 150 (AGORA SIM COMPLETA)
const SKILL_TREE = {
    // === CLASSES BASE ===
    'guerreiro': [
        { nivel: 1, nome: 'golpe_pesado' },
        { nivel: 10, nome: 'golpe_duplo' },
        { nivel: 20, nome: 'grito_guerra' },
        { nivel: 30, nome: 'quebra_escudo' },
        { nivel: 40, nome: 'investida' },
        { nivel: 50, nome: 'berserk' }
    ],
    'mago': [
        { nivel: 1, nome: 'ednalva' },
        { nivel: 10, nome: 'escudo_mana' },
        { nivel: 20, nome: 'raio_congelante' },
        { nivel: 30, nome: 'eletrocutar' },
        { nivel: 40, nome: 'vendaval' },
        { nivel: 50, nome: 'meteoro' }
    ],
    'ladino': [
        { nivel: 1, nome: 'ataque_furtivo' },
        { nivel: 10, nome: 'veneno' },
        { nivel: 20, nome: 'ponto_vital' },
        { nivel: 30, nome: 'bomba_fumaca' },
        { nivel: 40, nome: 'sangramento' },
        { nivel: 50, nome: 'assassinato' }
    ],
    'clerigo': [
        { nivel: 1, nome: 'luz_sagrada' },
        { nivel: 10, nome: 'curar_feridas' },
        { nivel: 20, nome: 'punicao' },
        { nivel: 30, nome: 'escudo_divino' },
        { nivel: 40, nome: 'purificacao' },
        { nivel: 50, nome: 'ressurreicao' }
    ],
    'necromante': [
        { nivel: 1, nome: 'drenar_vida' },
        { nivel: 10, nome: 'arise' },
        { nivel: 20, nome: 'praga' },
        { nivel: 30, nome: 'explosao_morto' },
        { nivel: 40, nome: 'ceifar' },
        { nivel: 50, nome: 'apocalipse' }
    ],
    'princesa': [
        { nivel: 1, nome: 'abraco_da_morte' },
        { nivel: 1, nome: 'beijo_hipnotizante' },
        { nivel: 1, nome: 'ilusao' },
        { nivel: 1, nome: 'chama_pito' }
    ],

    // === CLASSES EVOLUÍDAS (REBIRTH 1) ===
    'paladino': [
        { nivel: 1, nome: 'golpe_divino' },
        { nivel: 10, nome: 'bencao_luz' },
        { nivel: 25, nome: 'escudo_absoluto' },
        { nivel: 50, nome: 'impacto_sagrado' },
        { nivel: 75, nome: 'aura_justica' },
        { nivel: 100, nome: 'julgamento_final' }
    ],
    'berserker': [
        { nivel: 1, nome: 'golpe_selvagem' },
        { nivel: 10, nome: 'corte_brutal' },
        { nivel: 25, nome: 'furia_cega' },
        { nivel: 50, nome: 'massacre' },
        { nivel: 75, nome: 'terremoto' },
        { nivel: 100, nome: 'ira_de_tyr' }
    ],
    'arquimago': [
        { nivel: 1, nome: 'raio_arcano' },
        { nivel: 10, nome: 'lanca_de_gelo' },
        { nivel: 25, nome: 'tempestade_arcana' },
        { nivel: 50, nome: 'chamas_negras' },
        { nivel: 75, nome: 'distorcao_espacial' },
        { nivel: 100, nome: 'buraco_negro' }
    ],
    'ilusionista': [
        { nivel: 1, nome: 'dardo_ilusorio' },
        { nivel: 10, nome: 'confusao_mental' },
        { nivel: 25, nome: 'ilusao_mental' },
        { nivel: 50, nome: 'pesadelo' },
        { nivel: 75, nome: 'quebra_mente' },
        { nivel: 100, nome: 'controle_absoluto' }
    ],
    'assassino': [
        { nivel: 1, nome: 'corte_sombrio' },
        { nivel: 10, nome: 'dardo_letal' },
        { nivel: 25, nome: 'danca_das_sombras' },
        { nivel: 50, nome: 'passo_fantasma' },
        { nivel: 75, nome: 'marca_da_morte' },
        { nivel: 100, nome: 'eclipse_letal' }
    ],
    'cacador': [
        { nivel: 1, nome: 'tiro_preciso' },
        { nivel: 10, nome: 'armadilha' },
        { nivel: 25, nome: 'chuva_flechas' },
        { nivel: 50, nome: 'flecha_explosiva' },
        { nivel: 75, nome: 'marca_cacador' },
        { nivel: 100, nome: 'disparo_dragao' }
    ],
    'sacerdote': [
        { nivel: 1, nome: 'fogo_celeste' },
        { nivel: 10, nome: 'cura_rapida' },
        { nivel: 25, nome: 'aura_purificadora' },
        { nivel: 50, nome: 'esplendor' },
        { nivel: 75, nome: 'bencao_dos_deuses' },
        { nivel: 100, nome: 'milagre_divino' }
    ],
    'inquisidor': [
        { nivel: 1, nome: 'chama_sagrada' },
        { nivel: 10, nome: 'penitencia' },
        { nivel: 25, nome: 'cruzada_fogo' },
        { nivel: 50, nome: 'luz_julgadora' },
        { nivel: 75, nome: 'marca_herege' },
        { nivel: 100, nome: 'purgatorio' }
    ],
    'lich': [
        { nivel: 1, nome: 'sifao_almas' },
        { nivel: 10, nome: 'toque_morbido' },
        { nivel: 25, nome: 'toque_da_morte' },
        { nivel: 50, nome: 'nevoa_putrida' },
        { nivel: 75, nome: 'lanca_de_ossos_negra' },
        { nivel: 100, nome: 'imortalidade' }
    ],
    'lorde_ossos': [
        { nivel: 1, nome: 'espeto_de_osso' },
        { nivel: 10, nome: 'barreira_ossea' },
        { nivel: 25, nome: 'exercito_ossos' },
        { nivel: 50, nome: 'prisao_esqueletica' },
        { nivel: 75, nome: 'golem_de_carne' },
        { nivel: 100, nome: 'cemiterio_maldito' }
    ]
};

// 🎁 SISTEMA DE GIFTS (CÓDIGOS PROMOCIONAIS)
const GIFTS = {
    'BETA2026': { xp: 5000, ouro: 10000, pontos: 5, limite: 50, desc: "Presente de Beta Tester!" },
    'MONARCA100': { xp: 1000, ouro: 5000, pontos: 0, limite: 100, desc: "Ouro do Rei!" },
    'SWORD_MASTER': { item: 'espada_lendaria', limite: 1, desc: "A Espada Excalibur (Para 1 pessoa!)" },
    'RESET_STATS': { acao: 'reset_stats', limite: 99999, desc: "Poção do Esquecimento (Reseta seus pontos de atributo)" }
};


// ⚠️ Mova o setInterval do clima para o index.js ou engine!
// Aqui só exportamos os DADOS.

module.exports = {
    CLASSES,
    SKILLS,
    CLASS_SKILLS,
    LOCAIS,
    CLIMAS,        // Só os dados dos climas
    MOBS,
    GUILDA_CONFIG,
    QUESTS_DATA,   // Novo
    PETS_DATA,     // Novo
    DUNGEON_DATA,  // Novo
    RECEITAS,      // Novo
    PRECOS,        // Novo
    LOOT_ITEMS,    // Novo
    HERBS,         // Novo
    POCOES,        // Novo
    SPRITES,
    SKILL_TREE,
    GIFTS          // Novo
};
