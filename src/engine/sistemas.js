const axios = require("axios");
const Jimp = require("jimp"); // Necessário para o Perfil
const { SPRITES, CLASSES, PETS_DATA } = require("../dados/constantes");

// 🧠 FUNÇÃO 0: VERIFICAR INTEGRIDADE
function verificarIntegridade(p) {
    if (!p.str) p.str = 5; if (!p.int) p.int = 5; if (!p.dex) p.dex = 5; if (!p.vit) p.vit = 5;
    if (!p.moedas) p.moedas = 0; if (!p.xp) p.xp = 0; if (!p.materiais) p.materiais = {};
    if (!p.mp) p.mp = 10;
    return p;
}

// 🧠 FUNÇÃO 1: CALCULAR STATUS TOTAL
function calcularStatus(p, climaAtual) {
    p = verificarIntegridade(p);
    const base = CLASSES[p.classe] || CLASSES["campones"] || { hp:100, mp:10, atk:5, def:0, tipo:"fisico" };

    let maxHp = base.hp + (p.vit * 12) + (p.equip?.hp || 0);
    let maxMp = base.mp + (p.int * 5);
    let defTotal = base.def + Math.floor(p.vit * 1.5) + (p.equip?.def || 0);
    let atkTotal = 0;
    let atributoPrincipal = "STR";

    if (base.tipo === "magico") {
        atkTotal = base.atk + (p.int * 2.5) + (p.equip?.atk || 0);
        atributoPrincipal = "INT";
    } else if (base.tipo === "destreza") {
        // Ladino/Assassino usa Destreza primariamente, e Força secundariamente
        atkTotal = base.atk + (p.dex * 2.0) + (p.str * 1.0) + (p.equip?.atk || 0);
        atributoPrincipal = "DEX";
    } else {
        atkTotal = base.atk + (p.str * 2.5) + (p.equip?.atk || 0);
        atributoPrincipal = "STR";
    }

    // PETS
    if (p.pet && PETS_DATA[p.pet]) {
        let dados = PETS_DATA[p.pet];
        if (dados.tipo === "hp") maxHp += dados.bonus;
        if (dados.tipo === "mp") maxMp += dados.bonus;
        if (dados.tipo === "atk") atkTotal += dados.bonus;
        if (dados.tipo === "def") defTotal += dados.bonus;
    }

    // CLIMA E HORÁRIO
    let hora = new Date().getHours();
    let isNoite = (hora >= 18 || hora < 6);
    // DEX influencia a chance de crítico
    let critChance = 0.1 + (p.dex || 0) * 0.01; // +1% de crítico por ponto de DEX
    p.bonusCritico = isNoite ? critChance + 0.10 : critChance;
    
    if (!isNoite) defTotal += Math.floor(defTotal * 0.10);
    if (climaAtual === "chuva" && base.tipo === "magico") atkTotal += Math.floor(atkTotal * 0.20);
    if (climaAtual === "calor" && base.tipo === "fisico") atkTotal += Math.floor(atkTotal * 0.15);

    // BUFFS
    if (p.buffs) {
        atkTotal += (p.buffs.atk || 0);
        defTotal += (p.buffs.def || 0);
    }

    // BUFF MULTIPLICADOR TEMPORÁRIO (Ex: MVP do Titã)
    if (p.buff_status_multi && p.buff_status_ate) {
        if (Date.now() <= p.buff_status_ate) {
            atkTotal = Math.floor(atkTotal * p.buff_status_multi);
            defTotal = Math.floor(defTotal * p.buff_status_multi);
            maxHp = Math.floor(maxHp * p.buff_status_multi);
            maxMp = Math.floor(maxMp * p.buff_status_multi);
        } else {
            // Expirou
            delete p.buff_status_multi;
            delete p.buff_status_ate;
        }
    }

    return { maxHp, maxMp, atkTotal, defTotal, atributoPrincipal, crit: p.bonusCritico, dex: p.dex };
}

// 🎨 FUNÇÃO 2: RENDERIZAR BATALHA (VISUAL NOVO VIA API) 🖼️✨
async function renderizarBatalha(player, mobName, mobHpAtual, mobHpMax, local, climaAtual) {
    try {
        let s = calcularStatus(player, climaAtual);
        // 👇 LINK DA SUA API NA VERCEL
        const apiUrl = `https://monarcas-api.vercel.app/api/batalha`; 
        
        const params = {
            nome: player.nome,
            classe: player.classe === 'lorde_ossos' ? 'lordedosossos' : (player.classe || "campones"),
            monstro: mobName, // Ex: "necromante"
            hp: player.hp,
            maxhp: s.maxHp,
            hpmonstro: mobHpAtual,
            maxhpmonstro: mobHpMax,
            local: local || "floresta"
        };

        const response = await axios.get(apiUrl, {
            params: params,
            responseType: "arraybuffer",
            timeout: 15000 // 15s timeout
        });

        return Buffer.from(response.data, "binary");

    } catch (e) {
        console.error("❌ Erro API Batalha:", e.message);
        return null;
    }
}

// 🎨 FUNÇÃO 3: RENDERIZAR DUNGEON (NOVA FUNÇÃO!) 🏰
// Usa a mesma API, mas passa o "tipoEvento" como monstro para desenhar Bau/Armadilha
async function renderizarDungeon(player, tipoEvento, salaNum) {
    try {
        let s = calcularStatus(player, "neutro");
        const apiUrl = `https://monarcas-api.vercel.app/api/batalha`; 
        
        // Mapeamento: se tipoEvento for "bau", a API busca "bau.png" em assets
        const params = {
            nome: player.nome,
            classe: player.classe || "campones",
            monstro: tipoEvento, // "bau", "armadilha", "corredor", "entrada"
            hp: player.hp,
            maxhp: s.maxHp,
            hpmonstro: salaNum, // Hack: Passamos o nº da sala aqui
            maxhpmonstro: 10,   // Valor dummy
            local: "dungeon"    // Define o background de dungeon
        };

        const response = await axios.get(apiUrl, {
            params: params,
            responseType: "arraybuffer"
        });

        return Buffer.from(response.data, "binary");
    } catch (e) {
        console.error("❌ Erro API Dungeon:", e.message);
        return null;
    }
}

// ⚔️ FUNÇÃO 4: ENGINE DE BATALHA (PvP e PvE)
function engineBatalha(p1, p2, nome1, nome2, climaAtual) {
    let log = "";
    let turno = 1;
    let vencedor = null;

    let stats1 = calcularStatus(p1, climaAtual);
    let stats2 = calcularStatus(p2, climaAtual);

    let hp1 = p1.hp; // Usar HP atual do jogador
    let hp2 = p2.hp; // Usar HP atual do oponente

    log += `⚔️ *INÍCIO DO DUELO:* ${nome1} vs ${nome2}\n\n`;

    while (hp1 > 0 && hp2 > 0 && turno < 20) { // Limite de turnos para evitar loop infinito
        log += `*--- TURNO ${turno} ---*\n`;

        // Ataque do Jogador 1
        let dano1 = Math.max(0, Math.floor(stats1.atkTotal * (0.8 + Math.random() * 0.4) - stats2.defTotal / 2));
        let isCrit1 = Math.random() < (stats1.crit || 0.1);
        if (isCrit1) dano1 = Math.floor(dano1 * 1.5);
        hp2 -= dano1;
        log += `${nome1} atacou ${nome2} causando *${dano1}* de dano${isCrit1 ? " 💥 (Crítico!)" : ""}. (HP: ${Math.max(0, hp2)})\n`;

        if (hp2 <= 0) {
            vencedor = "A";
            log += `\n${nome2} foi derrotado!\n`;
            break;
        }

        // Ataque do Jogador 2
        let dano2 = Math.max(0, Math.floor(stats2.atkTotal * (0.8 + Math.random() * 0.4) - stats1.defTotal / 2));
        let isCrit2 = Math.random() < (stats2.crit || 0.1);
        if (isCrit2) dano2 = Math.floor(dano2 * 1.5);
        hp1 -= dano2;
        log += `${nome2} atacou ${nome1} causando *${dano2}* de dano${isCrit2 ? " 💥 (Crítico!)" : ""}. (HP: ${Math.max(0, hp1)})\n`;

        if (hp1 <= 0) {
            vencedor = "B";
            log += `\n${nome1} foi derrotado!\n`;
            break;
        }

        turno++;
    }

    if (!vencedor) {
        log += "\nO duelo terminou em empate por limite de turnos!\n";
        // Se empatar, o jogador com mais HP restante vence
        if (hp1 > hp2) vencedor = "A";
        else if (hp2 > hp1) vencedor = "B";
        else vencedor = "Empate";
    }

    // Atualizar HP dos jogadores no DB (se for PvP, PvE é tratado no comando)
    p1.hp = Math.max(0, hp1);
    p2.hp = Math.max(0, hp2);

    return { log, vencedor };
}

// 👤 FUNÇÃO 5: GERAR CARD DE PERFIL (MANTIDA ORIGINAL COM JIMP)
async function gerarPerfilImagem(p, stats, pfpUrl) {
    try {
        // Se não tiver rpg.jpg, cria fundo preto
        let fundoUrl = "./rpg.jpg";
        let image = await Jimp.read(fundoUrl).catch(() => new Jimp(800, 500, 0x000000ff));
        image.resize(800, 500);

        // Painel
        let painel = new Jimp(720, 420, 0x000000BF);
        image.composite(painel, 40, 40);

        // Fontes
        let fonteTitulo = await Jimp.loadFont(Jimp.FONT_SANS_32_WHITE);
        let fonteTexto = await Jimp.loadFont(Jimp.FONT_SANS_16_WHITE);

        // Avatar
        let avatar = await Jimp.read(pfpUrl).catch(() => null);
        if (!avatar) avatar = await Jimp.read("https://i.imgur.com/6t05F0x.jpeg");
        
        avatar.resize(140, 140);
        avatar.circle();
        let sombra = new Jimp(146, 146, 0x000000FF);
        sombra.circle();
        image.composite(sombra, 57, 57);
        image.composite(avatar, 60, 60);

        // Textos
        let nomeDisplay = (p.nome || "Desconhecido").toUpperCase().substring(0, 20);
        image.print(fonteTitulo, 230, 60, nomeDisplay);

        const TITULOS_REBIRTH = { 0: "Viajante", 1: "Lendário", 2: "Semideus", 3: "Deus", 4: "Deus Supremo", 5: "Entidade Cósmica" };
        let titulo = TITULOS_REBIRTH[p.rebirth || 0] || "???";
        let classeNome = (p.classe || "Campones").toUpperCase();
        
        image.print(fonteTexto, 230, 105, `CLASSE: ${classeNome}  |  NVL: ${p.nivel}`);
        image.print(fonteTexto, 230, 130, `PATENTE: ${titulo}`);
        
        let localNome = (p.local || "floresta").toUpperCase();
        image.print(fonteTexto, 230, 165, `LOCAL: ${localNome}`);
        
        let arma = p.equip ? p.equip.nome : "Mãos Nuas";
        image.print(fonteTexto, 230, 190, `ARMA: ${arma}`);

        // Status
        let yStats = 240;
        image.print(fonteTexto, 60, yStats, `ATK TOTAL: ${stats.atkTotal}`);
        image.print(fonteTexto, 60, yStats + 25, `DEF TOTAL: ${stats.defTotal}`);
        
        image.print(fonteTexto, 300, yStats, `STR: ${p.str}   INT: ${p.int}`);
        image.print(fonteTexto, 300, yStats + 25, `DEX: ${p.dex}   VIT: ${p.vit}`);
        
        image.print(fonteTexto, 550, yStats, `OURO: ${p.moedas}`);
        image.print(fonteTexto, 550, yStats + 25, `PTS: ${p.pontos}`);

        // Barras
        function drawBarJimp(img, x, y, w, h, corHex, pct) {
            let fillW = Math.floor(w * pct);
            if (fillW < 0) fillW = 0; if (fillW > w) fillW = w;
            img.scan(x, y, w, h, function(xx, yy, idx) {
                this.bitmap.data[idx + 0] = 30; this.bitmap.data[idx + 1] = 30; this.bitmap.data[idx + 2] = 30; this.bitmap.data[idx + 3] = 255;
                if (xx < x + fillW) {
                    if (corHex === "red") { this.bitmap.data[idx]=220; this.bitmap.data[idx+1]=20; this.bitmap.data[idx+2]=60; }
                    if (corHex === "blue") { this.bitmap.data[idx]=0; this.bitmap.data[idx+1]=191; this.bitmap.data[idx+2]=255; }
                    if (corHex === "green") { this.bitmap.data[idx]=50; this.bitmap.data[idx+1]=205; this.bitmap.data[idx+2]=50; }
                    this.bitmap.data[idx + 3] = 255;
                }
            });
        }

        let xpReq = p.nivel * 500;
        image.print(fonteTexto, 60, 310, "HP");
        drawBarJimp(image, 100, 310, 600, 15, "red", p.hp/stats.maxHp);
        
        image.print(fonteTexto, 60, 340, "MP");
        drawBarJimp(image, 100, 340, 600, 15, "blue", p.mp/stats.maxMp);
        
        image.print(fonteTexto, 60, 370, "XP");
        drawBarJimp(image, 100, 370, 600, 15, "green", p.xp/xpReq);
        
        image.print(fonteTexto, 350, 310, `${p.hp}/${stats.maxHp}`);
        image.print(fonteTexto, 350, 340, `${p.mp}/${stats.maxMp}`);

        return await image.getBufferAsync(Jimp.MIME_JPEG);
    } catch (e) {
        console.error("Erro Perfil Jimp:", e);
        return null;
    }
}

module.exports = {
    verificarIntegridade,
    calcularStatus,
    engineBatalha,
    renderizarBatalha,
    renderizarDungeon,
    gerarPerfilImagem
};
