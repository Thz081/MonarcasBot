// 📂 src/comandos/mundo_subcomandos/clima.js
const { CLIMAS } = require("../../dados/constantes");

async function clima(sock, from, climaGlobal) {
    let hora = new Date().getHours();
    let periodo = (hora >= 6 && hora < 18) ? "☀️ Dia" : "🌑 Noite";
    let c = (CLIMAS && CLIMAS[climaGlobal]) ? CLIMAS[climaGlobal] : { nome: "Neutro", desc: "Nada acontece." };
    
    let msg = `🌍 *BOLETIM METEOROLÓGICO*\n\n`;
    msg += `⏰ *Horário:* ${periodo} (${hora}h)\n`;
    msg += `🌡️ *Clima:* ${c.nome}\n`;
    msg += `📢 *Efeito:* ${c.desc}\n\n`;
    if (periodo.includes("Noite")) msg += `🌑 *Bônus Noturno:* +10% Chance de Crítico (Sombras).`;
    else msg += `☀️ *Bônus Diurno:* +10% Defesa (Visibilidade).`;
    return sock.sendMessage(from, { text: msg });
}

module.exports = { clima };
