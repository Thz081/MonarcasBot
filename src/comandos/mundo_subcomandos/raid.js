// 📂 src/comandos/mundo_subcomandos/raid.js
const fs = require("fs-extra");
const { calcularStatus } = require("../../engine/sistemas");

async function raid(sock, from, message, db, user, args, playersPath, climaGlobal) {
    if (!db["_WORLD_BOSS_"] || !db["_WORLD_BOSS_"].ativo) {
        if (args[0] === "invocar") {
            db["_WORLD_BOSS_"] = {
                ativo: true,
                nome: "👹 TITÃ COLOSSAL",
                hp: 1000000,
                maxHp: 1000000,
                atk: 500,
                participantes: {}
            };
            fs.writeJsonSync(playersPath, db);
            return sock.sendMessage(from, { text: "🚨 *ALERTA GLOBAL!* 🚨\n\nO 👹 *TITÃ COLOSSAL* APARECEU!\nHP: 1.000.000\n\nReúnam-se e digitem: *.raid atacar*" });
        }
        return sock.sendMessage(from, { text: "💤 O mundo está em paz. (Use .raid invocar)" });
    }

    let boss = db["_WORLD_BOSS_"];

    if (!args[0]) {
        let porcentagem = Math.floor((boss.hp / boss.maxHp) * 100);
        let barra = "🟥".repeat(Math.floor(porcentagem / 10)) + "⬜".repeat(10 - Math.floor(porcentagem / 10));
        let ranking = Object.entries(boss.participantes).sort((a, b) => b[1] - a[1]).slice(0, 3);
        let topText = ranking.map((r, i) => `${i + 1}º ${r[0]} (${r[1]})`).join("\n");
        return sock.sendMessage(from, { text: `👹 *RAID GLOBAL*\n\nVida: ${barra} [${boss.hp}]\n\n🏆 *Destaques:*\n${topText || "Ninguém atacou ainda."}\n\n👉 Use: *.raid atacar*` });
    }

    if (args[0] === "atacar") {
        if (!db[user]) return sock.sendMessage(from, { text: "❌ Crie conta." });
        let p = db[user];
        if (p.hp <= 0) return sock.sendMessage(from, { text: "💀 Você está morto! Use `.curar` ou poções antes de tentar peitar o Titã." });

        // Cooldown de 5 segundos
        const agora = Date.now();
        const cdRaid = 5 * 1000;
        if (p.cd_raid && agora - p.cd_raid < cdRaid) {
            let rest = Math.ceil((cdRaid - (agora - p.cd_raid)) / 1000);
            return sock.sendMessage(from, { text: `⏳ Recarregando energias... aguarde ${rest}s` });
        }
        p.cd_raid = agora;

        let stats = calcularStatus(p, climaGlobal);
        
        // 1. O Boss revida primeiro!
        let danoBoss = Math.floor(boss.atk * (0.8 + Math.random() * 0.4));
        let danoRealBoss = Math.max(10, danoBoss - Math.floor(stats.defTotal / 2));
        
        p.hp -= danoRealBoss;
        if (p.hp <= 0) {
            p.hp = 0;
            fs.writeJsonSync(playersPath, db);
            return sock.sendMessage(from, { text: `💀 *VOCÊ FOI ESMAGADO PELO TITÃ!*\nEle te causou ${danoRealBoss} de dano e você morreu. Use .curar para voltar à luta.` });
        }

        // 2. O jogador ataca
        let dano = Math.floor(stats.atkTotal * (0.8 + Math.random() * 0.4));
        let isCrit = Math.random() < (stats.crit || 0.1);
        if (isCrit) dano = Math.floor(dano * 1.5);

        boss.hp -= dano;
        if (!boss.participantes[p.nome]) boss.participantes[p.nome] = 0;
        boss.participantes[p.nome] += dano;

        if (boss.hp <= 0) {
            boss.hp = 0;
            boss.ativo = false;
            let ranking = Object.entries(boss.participantes).sort((a, b) => b[1] - a[1]);
            let msgFim = `💀 *O TITÃ CAIU!* 💀\n\n🏆 *RECOMPENSAS ENVIADAS:*\n`;

            for (let idPlayer in db) {
                if (idPlayer === "_WORLD_BOSS_") continue;
                let jogador = db[idPlayer];
                let danoCausado = boss.participantes[jogador.nome];
                if (danoCausado && danoCausado > 0) {
                    let rankPos = ranking.findIndex(r => r[0] === jogador.nome) + 1;
                    let ouroGanho = 1000;
                    let xpGanho = 2000;
                    let itemDrop = "";

                    if (rankPos === 1) {
                        ouroGanho = 10000000; xpGanho = 1000000000; itemDrop = "caixa_secreta";
                        jogador.buff_status_multi = 3; // +200% status = x3
                        jogador.buff_status_ate = Date.now() + (48 * 60 * 60 * 1000); // 48 horas
                        jogador.buff_xp_valor = 3; // +200% xp = x3
                        jogador.buff_xp_ate = Date.now() + (48 * 60 * 60 * 1000);
                        jogador.buff_ouro_valor = 3; // +200% ouro = x3
                        jogador.buff_ouro_ate = Date.now() + (48 * 60 * 60 * 1000);
                        msgFim += `🥇 *${jogador.nome}* (MVP!)\n🎁 *RECOMPENSAS DO MVP:*\n💰 10.000.000 Ouro\n✨ 1.000.000.000 XP\n📦 1x Caixa Secreta\n⚡ *BUFF COLOSSAL (48 HORAS):*\n📈 +200% em Vida, Mana, Atk e Def\n💰 +200% de Ouro em batalhas e missões\n✨ +200% de XP em batalhas e missões\n\n`;
                    } else if (rankPos <= 3) {
                        ouroGanho = 5000; xpGanho = 5000; itemDrop = "caixa_lendaria";
                    } else {
                        ouroGanho += Math.floor(danoCausado / 10);
                    }

                    jogador.moedas += ouroGanho;
                    jogador.xp += xpGanho;
                    if (itemDrop) {
                        if (!jogador.materiais) jogador.materiais = {};
                        jogador.materiais[itemDrop] = (jogador.materiais[itemDrop] || 0) + 1;
                    }
                }
            }
            delete db["_WORLD_BOSS_"];
            fs.writeJsonSync(playersPath, db);
            return sock.sendMessage(from, { text: msgFim });
        } else {
            fs.writeJsonSync(playersPath, db);
            return sock.sendMessage(from, { text: `⚔️ *BATE-VOLTA COLOSSAL* ⚔️\n\n👹 O Titã te deu *${danoRealBoss}* de dano! (Seu HP: ${p.hp}/${stats.maxHp})\n🗡️ Você atacou e deu *${dano}*${isCrit ? " 💥" : ""}!\n\n❤️ HP do Boss: ${boss.hp} restantes.` });
        }
    }
    return true;
}

module.exports = { raid };
