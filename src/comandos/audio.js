// 📂 src/comandos/audio.js
// Módulo de Efeitos de Áudio
const fs = require('fs-extra');
const path = require('path');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;
const { downloadMediaMessage } = require('@whiskeysockets/baileys');

// Configura o caminho do ffmpeg
ffmpeg.setFfmpegPath(ffmpegPath);

// Pasta temporária
const TMP_DIR = path.join(__dirname, '..', '..', 'tmp');
fs.ensureDirSync(TMP_DIR);

/**
 * Baixa um áudio de uma mensagem do WhatsApp
 */
async function baixarAudio(msg, sock) {
    try {
        const buffer = await downloadMediaMessage(
            msg,
            'buffer',
            {},
            {
                logger: { info: () => {}, error: () => {}, warn: () => {}, debug: () => {}, trace: () => {}, child: () => ({ info: () => {}, error: () => {}, warn: () => {}, debug: () => {}, trace: () => {} }) },
                reuploadRequest: sock.updateMediaMessage
            }
        );
        return buffer;
    } catch (err) {
        console.error('Erro ao baixar áudio:', err.message);
        return null;
    }
}

/**
 * Aplica filtros de áudio usando FFmpeg
 * @param {Buffer} buffer - Buffer do áudio original
 * @param {string[]} filters - Array de filtros FFmpeg
 * @returns {Promise<Buffer>} - Buffer do áudio processado
 */
async function processarAudio(buffer, filters) {
    const inputPath = path.join(TMP_DIR, `aud_in_${Date.now()}.ogg`);
    const outputPath = path.join(TMP_DIR, `aud_out_${Date.now()}.mp3`);

    try {
        fs.writeFileSync(inputPath, buffer);

        await new Promise((resolve, reject) => {
            let cmd = ffmpeg(inputPath);
            
            if (filters.length > 0) {
                cmd = cmd.audioFilter(filters);
            }

            cmd
                .toFormat('mp3')
                .save(outputPath)
                .on('end', resolve)
                .on('error', reject);
        });

        const result = fs.readFileSync(outputPath);
        return result;
    } finally {
        if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
        if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
    }
}

async function comandosAudio(sock, from, msg, db, user, command, args, msgType, quotedMsg, quotedType) {

    // Lista de comandos de áudio
    const AUDIO_COMMANDS = ['grave', 'agudo', 'rapido', 'lento', 'bass', 'eco', 'reverse', 'reverso', 'chipmunk', 'demon', 'demonio'];
    if (!AUDIO_COMMANDS.includes(command)) return false;

    // Pega o buffer de áudio (do próprio msg ou do quoted)
    let audioBuffer = null;

    if (msgType === 'audioMessage') {
        audioBuffer = await baixarAudio(msg, sock);
    } else if (quotedType === 'audioMessage' && quotedMsg) {
        const fakeMsg = { ...msg, message: { audioMessage: quotedMsg } };
        audioBuffer = await baixarAudio(fakeMsg, sock);
    }

    if (!audioBuffer) {
        return sock.sendMessage(from, { text: "🎵 *Responda um áudio* com o comando!\nEx: Responda com *.grave* ou *.bass*" });
    }

    await sock.sendMessage(from, { react: { text: "⏳", key: msg.key } });

    try {
        let filters = [];
        let emoji = "";
        let nome = "";

        switch (command) {
            // 🔈 VOZ GRAVE
            case 'grave':
                filters = ['asetrate=44100*0.8', 'aresample=44100'];
                emoji = "🔈";
                nome = "Grave";
                break;

            // 🔊 VOZ AGUDA
            case 'agudo':
                filters = ['asetrate=44100*1.4', 'aresample=44100'];
                emoji = "🔊";
                nome = "Agudo";
                break;

            // ⏩ ACELERADO (2x)
            case 'rapido':
                filters = ['atempo=2.0'];
                emoji = "⏩";
                nome = "Rápido";
                break;

            // 🐌 DESACELERADO (0.5x)
            case 'lento':
                filters = ['atempo=0.5'];
                emoji = "🐌";
                nome = "Lento";
                break;

            // 🔊 BASS BOOST
            case 'bass':
                filters = ['bass=g=20', 'volume=1.5'];
                emoji = "🔊";
                nome = "Bass Boost";
                break;

            // 🏔️ ECO / REVERB
            case 'eco':
                filters = ['aecho=0.8:0.88:60:0.4'];
                emoji = "🏔️";
                nome = "Eco";
                break;

            // 🔄 REVERSO
            case 'reverse':
            case 'reverso':
                filters = ['areverse'];
                emoji = "🔄";
                nome = "Reverso";
                break;

            // 🐿️ CHIPMUNK (Agudo extremo)
            case 'chipmunk':
                filters = ['asetrate=44100*1.8', 'aresample=44100'];
                emoji = "🐿️";
                nome = "Chipmunk";
                break;

            // 😈 DEMÔNIO (Grave extremo)
            case 'demon':
            case 'demonio':
                filters = ['asetrate=44100*0.6', 'aresample=44100', 'bass=g=15'];
                emoji = "😈";
                nome = "Demônio";
                break;
        }

        const resultado = await processarAudio(audioBuffer, filters);
        
        await sock.sendMessage(from, {
            audio: resultado,
            mimetype: 'audio/mpeg',
            ptt: false  // Envia como ÁUDIO NORMAL (evita o bug do WhatsApp no celular)
        });

        await sock.sendMessage(from, { react: { text: emoji, key: msg.key } });
        return true;

    } catch (err) {
        console.error(`Erro no efeito de áudio (${command}):`, err);
        await sock.sendMessage(from, { react: { text: "❌", key: msg.key } });
        return sock.sendMessage(from, { text: `❌ Erro ao aplicar efeito *${command}*. Tente com outro áudio.` });
    }
}

module.exports = { comandosAudio };
