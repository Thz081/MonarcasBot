// Utilitários: dado, sorteio e escolha.
async function comandosUtilidades(sock, from, msg, db, user, command, args) {
    // 🎲 DADO (.dado / .d20)
    // ==========================================
    if (command === 'dado' || command === 'roll' || /^d\d+$/.test(command)) {
        // Detecta tipo de dado: .d6, .d20, .d100, etc
        let lados = 6; // Padrão: d6
        
        if (command === 'dado' || command === 'roll') {
            if (args[0] !== undefined) {
                const solicitado = Number(args[0]);
                if (!Number.isSafeInteger(solicitado) || solicitado < 2 || solicitado > 1000) {
                    return sock.sendMessage(from, { text: "❌ O dado precisa ter de 2 a 1000 lados." });
                }
                lados = solicitado;
            }
        } else if (command.startsWith('d') && command.length > 1) {
            let num = parseInt(command.slice(1));
            if (!isNaN(num) && num > 0) lados = num;
        }

        // Limita o tamanho do dado
        if (lados < 2) lados = 2;
        if (lados > 1000) lados = 1000;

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
