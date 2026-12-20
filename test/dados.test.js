const test = require('node:test');
const assert = require('node:assert/strict');
const { comandosUtilidades } = require('../src/comandos/utilidades');

async function jogar(comando, args) {
    const mensagens = [];
    const socket = { sendMessage: async (_, { text }) => mensagens.push(text) };
    const tratado = await comandosUtilidades(socket, 'grupo-teste', {}, {}, {}, comando, args);
    assert.equal(tratado, true);
    assert.equal(mensagens.length, 1);
    return mensagens[0];
}

for (const lados of [0, 1, 2, 20, 1000, 1001]) {
    test(`valida ${lados} lados nos três comandos`, async () => {
        for (const comando of ['dado', 'roll', 'd' + lados]) {
            const texto = await jogar(comando, comando.startsWith('d' + lados) ? [] : [String(lados)]);
            if (lados < 2 || lados > 1000) {
                assert.match(texto, /2 a 1000 lados/);
            } else {
                assert.ok(texto.includes('ROLANDO D' + lados + '...'));
                const valor = Number(texto.match(/Resultado: \*(\d+)\*/)[1]);
                assert.ok(valor >= 1 && valor <= lados);
            }
        }
    });
}

test('usa seis lados por padrão e recusa frações', async () => {
    for (const comando of ['dado', 'roll']) {
        assert.match(await jogar(comando, []), /ROLANDO D6/);
        assert.match(await jogar(comando, ['2.5']), /2 a 1000 lados/);
    }
});
