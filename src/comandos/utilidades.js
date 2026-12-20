// Utilitários: dado, sorteio e escolha.
async function comandosUtilidades(sock, from, msg, db, user, command, args) {
    // 🎲 DADO (.dado / .d20)
    // ==========================================
    if (command === 'dado' || command === 'roll' || /^d\d+$/.test(command)) {
        const entrada = command === 'dado' || command === 'roll' ? args[0] : command.slice(1);
        const lados = entrada === undefined ? 6 : Number(entrada);
        if (!Number.isSafeInteger(lados) || lados < 2 || lados > 1000) {
            await sock.sendMessage(from, { text: "❌ O dado precisa ter de 2 a 1000 lados." });
            return true;
        }

        let resultado = Math.floor(Math.random() * lados) + 1;
        
        // Visual legal com emojis
        let faces = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
        let emoji = lados <= 6 ? (faces[resultado - 1] || '🎲') : '🎲';

        // Resultado crítico pra d20 (RPG style)
        let extra = "";
        if (lados === 20) {
            if (resultado === 20) extra = "\n⚡ *CRITICAL HIT!* ⚡";
            else if (resultado === 1) extra = "\n💀 *CRITICAL FAIL!* 💀";
        }

        await sock.sendMessage(from, { 
            text: `${emoji} *ROLANDO D${lados}...*\n\n🎯 Resultado: *${resultado}*${extra}` 
        });
        return true;
    }

    // ==========================================
    // 🎰 SORTEIO (.sorteio)
    // ==========================================
    if (command === 'sorteio' || command === 'sortear') {
        const max = args[0] === undefined ? 100 : Number(args[0]);
        if (!Number.isSafeInteger(max) || max < 2 || max > 1000000) {
            return sock.sendMessage(from, { text: "❌ Informe um limite inteiro entre 2 e 1.000.000." });
        }
        
        let resultado = Math.floor(Math.random() * max) + 1;
        
        await sock.sendMessage(from, { 
            text: `🎰 *SORTEIO*\n\nNúmero de 1 a ${max}:\n🎯 *${resultado}*` 
        });
        return true;
    }

    // ==========================================
    // 🪙 CARA OU COROA (.moeda)
    // ==========================================
    if (command === 'moeda' || command === 'coinflip') {
        let resultado = Math.random() < 0.5 ? 'CARA' : 'COROA';
        let emoji = resultado === 'CARA' ? '👤' : '🦅';
        
        await sock.sendMessage(from, { 
            text: `🪙 *LANÇANDO MOEDA...*\n\n${emoji} Resultado: *${resultado}*` 
        });
        return true;
    }

    // ==========================================
    // 📏 ESCOLHER (.escolher)
    // ==========================================
    if (command === 'escolher' || command === 'escolha') {
        if (!args.length) {
            return sock.sendMessage(from, { text: "📏 Use: *.escolher opção1, opção2, opção3*" });
        }

        let opcoes = args.join(' ').split(',').map(o => o.trim()).filter(o => o);
        if (opcoes.length < 2) {
            return sock.sendMessage(from, { text: "❌ Dê pelo menos 2 opções separadas por vírgula!" });
        }

        let escolhido = opcoes[Math.floor(Math.random() * opcoes.length)];
        
        await sock.sendMessage(from, { 
            text: `🤔 *ESCOLHENDO...*\n\nEntre: ${opcoes.join(' | ')}\n\n✅ Resposta: *${escolhido}*` 
        });
        return true;
    }

    return false;
}

module.exports = { comandosUtilidades };
