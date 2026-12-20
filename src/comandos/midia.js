// 📂 src/comandos/midia.js
// Módulo de Figurinhas e Efeitos de Imagem
const sharp = require('sharp');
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
 * Converte um buffer de imagem em figurinha (WebP 512x512, cover mode, sem bordas)
 */
async function imageToSticker(buffer) {
  return await sharp(buffer)
    .resize(512, 512, {
      fit: 'cover',        // Preenche o quadrado inteiro, cortando o excesso
      position: 'centre'   // Centraliza o crop
    })
    .webp({ quality: 80 })
    .toBuffer();
}

/**
 * Converte um buffer de vídeo em figurinha animada (WebP)
 * Multi-pass: tenta configurações progressivamente mais agressivas até caber em 1MB
 */
async function videoToSticker(buffer) {
    const inputPath = path.join(TMP_DIR, `vid_${Date.now()}.mp4`);

    // Configurações progressivas: cada pass é mais agressivo
    const passes = [
        { maxTime: 10, fps: 8,  size: 512, quality: 25, label: 'Alta' },
        { maxTime: 8,  fps: 6,  size: 384, quality: 15, label: 'Média' },
        { maxTime: 6,  fps: 5,  size: 256, quality: 10, label: 'Baixa' },
    ];

    try {
        fs.writeFileSync(inputPath, buffer);

        for (const pass of passes) {
            const outputPath = path.join(TMP_DIR, `stk_${Date.now()}_${pass.label}.webp`);
            try {
                await new Promise((resolve, reject) => {
                    ffmpeg(inputPath)
                        .inputOptions([`-t`, `${pass.maxTime}`]) // Corta o vídeo
                        .addOutputOptions([
                            '-vcodec', 'libwebp',
                            '-vf', `fps=fps=${pass.fps},scale=${pass.size}:${pass.size}:flags=lanczos:force_original_aspect_ratio=increase,crop=${pass.size}:${pass.size}`,
                            '-lossless', '0',
                            '-compression_level', '5',
                            '-q:v', `${pass.quality}`,
                            '-loop', '0',
                            '-preset', 'default',
                            '-an',
                            '-vsync', '0'
                        ])
                        .toFormat('webp')
                        .save(outputPath)
                        .on('end', resolve)
                        .on('error', reject);
                });

                const stickerBuffer = fs.readFileSync(outputPath);
                fs.unlinkSync(outputPath);

                // Se coube em 1MB, sucesso!
                if (stickerBuffer.length <= 1024 * 1024) {
                    console.log(`✅ Figurinha criada no pass ${pass.label} (${(stickerBuffer.length / 1024).toFixed(0)}KB)`);
                    return stickerBuffer;
                }

                console.log(`⚠️ Pass ${pass.label}: ${(stickerBuffer.length / 1024).toFixed(0)}KB > 1MB, tentando próximo...`);
            } catch (e) {
                if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
                console.error(`❌ Pass ${pass.label} falhou:`, e.message);
            }
        }

        // Se nenhum pass funcionou, retorna o último resultado mesmo assim
        // (a checagem de tamanho nos comandos vai barrar se necessário)
        const lastPath = path.join(TMP_DIR, `stk_final_${Date.now()}.webp`);
        const lastPass = passes[passes.length - 1];
        await new Promise((resolve, reject) => {
            ffmpeg(inputPath)
                .inputOptions([`-t`, `4`]) // Último recurso: só 4 segundos
                .addOutputOptions([
                    '-vcodec', 'libwebp',
                    '-vf', `fps=fps=4,scale=200:200:flags=lanczos:force_original_aspect_ratio=increase,crop=200:200`,
                    '-lossless', '0',
                    '-compression_level', '6',
                    '-q:v', '5',
                    '-loop', '0',
                    '-preset', 'default',
                    '-an',
                    '-vsync', '0'
                ])
                .toFormat('webp')
                .save(lastPath)
                .on('end', resolve)
                .on('error', reject);
        });
        const finalBuffer = fs.readFileSync(lastPath);
        fs.unlinkSync(lastPath);
        console.log(`⚠️ Pass Final (Emergência): ${(finalBuffer.length / 1024).toFixed(0)}KB`);
        return finalBuffer;

    } finally {
        if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
    }
}

/**
 * Baixa mídia de uma mensagem do WhatsApp
 */
async function baixarMidia(msg, sock) {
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
        console.error('Erro ao baixar mídia:', err.message);
        return null;
    }
}

async function comandosMidia(sock, from, msg, db, user, command, args, msgType, quotedMsg, quotedType) {
    // ==========================================
    // 🖼️ FIGURINHA DE IMAGEM / VÍDEO (.fig)
    // ==========================================
    if (command === 'fig' || command === 'figurinha' || command === 'sticker' || command === 's') {

        // CASO 1: Mensagem É uma imagem com legenda .fig
        if (msgType === 'imageMessage') {
            const buffer = await baixarMidia(msg, sock);
            if (!buffer) return sock.sendMessage(from, { text: "❌ Não consegui baixar a imagem." });

            // Checa se é GIF/vídeo disfarçado
            const mimetype = msg.message?.imageMessage?.mimetype || '';
            const isVideo = mimetype.includes('video') || mimetype.includes('gif');

            try {
                if (isVideo) {
                    const sticker = await videoToSticker(buffer);
                    if (sticker.length > 1024 * 1024) return sock.sendMessage(from, { text: "❌ GIF muito pesado." });
                    await sock.sendMessage(from, { sticker });
                } else {
                    const sticker = await imageToSticker(buffer);
                    await sock.sendMessage(from, { sticker });
                }
                return true;
            } catch (e) {
                // Fallback: tenta o outro método
                try {
                    const sticker = isVideo ? await imageToSticker(buffer) : await videoToSticker(buffer);
                    await sock.sendMessage(from, { sticker });
                    return true;
                } catch (e2) {
                    console.error('Erro fig imagem:', e.message);
                    return sock.sendMessage(from, { text: "❌ Erro ao criar figurinha." });
                }
            }
        }

        // CASO 2: Mensagem É um vídeo com legenda .fig
        if (msgType === 'videoMessage') {
            await sock.sendMessage(from, { text: "⏳ Processando vídeo... aguarde." });
            const buffer = await baixarMidia(msg, sock);
            if (!buffer) return sock.sendMessage(from, { text: "❌ Não consegui baixar o vídeo." });

            try {
                const sticker = await videoToSticker(buffer);
                // Verifica se o arquivo não ficou muito grande ( > 1MB)
                if (sticker.length > 1024 * 1024) {
                    return sock.sendMessage(from, { text: "❌ Vídeo muito longo/pesado pra figurinha. Tente com um vídeo mais curto." });
                }
                await sock.sendMessage(from, { sticker });
                return true;
            } catch (e) {
                console.error('Erro fig vídeo:', e);
                return sock.sendMessage(from, { text: "❌ Erro ao criar figurinha de vídeo." });
            }
        }

        // CASO 3: Respondeu a uma imagem (ou GIF disfarçado de imagem)
        if (quotedType === 'imageMessage' && quotedMsg) {
            // GIFs e vídeos podem vir como imageMessage em certos casos
            const mimetype = quotedMsg.mimetype || '';
            const isVideo = mimetype.includes('video') || mimetype.includes('gif') || quotedMsg.gifPlayback;

            if (isVideo) {
                // É um GIF/vídeo, redireciona pro processamento de vídeo
                await sock.sendMessage(from, { text: "⏳ Processando GIF... aguarde." });
                const fakeMsg = { ...msg, message: { imageMessage: quotedMsg } };
                const buffer = await baixarMidia(fakeMsg, sock);
                if (!buffer) return sock.sendMessage(from, { text: "❌ Não consegui baixar o GIF." });

                try {
                    const sticker = await videoToSticker(buffer);
                    if (sticker.length > 1024 * 1024) {
                        return sock.sendMessage(from, { text: "❌ GIF muito pesado pra figurinha." });
                    }
                    await sock.sendMessage(from, { sticker });
                    return true;
                } catch (e) {
                    console.error('Erro fig gif quoted:', e);
                    return sock.sendMessage(from, { text: "❌ Erro ao criar figurinha do GIF." });
                }
            }

            // É uma imagem normal
            const fakeMsg = { ...msg, message: { imageMessage: quotedMsg } };
            const buffer = await baixarMidia(fakeMsg, sock);
            if (!buffer) return sock.sendMessage(from, { text: "❌ Não consegui baixar a imagem." });

            try {
                const sticker = await imageToSticker(buffer);
                await sock.sendMessage(from, { sticker });
                return true;
            } catch (e) {
                // FALLBACK: Se sharp falhou, pode ser um vídeo/GIF mal identificado
                console.log('⚠️ imageToSticker falhou, tentando como vídeo...');
                try {
                    const sticker = await videoToSticker(buffer);
                    if (sticker.length > 1024 * 1024) {
                        return sock.sendMessage(from, { text: "❌ Mídia muito pesada pra figurinha." });
                    }
                    await sock.sendMessage(from, { sticker });
                    return true;
                } catch (e2) {
                    console.error('Erro fig quoted (imagem e vídeo falharam):', e.message);
                    return sock.sendMessage(from, { text: "❌ Formato não suportado pra figurinha." });
                }
            }
        }

        // CASO 4: Respondeu a um vídeo
        if (quotedType === 'videoMessage' && quotedMsg) {
            await sock.sendMessage(from, { text: "⏳ Processando vídeo... aguarde." });
            const fakeMsg = { ...msg, message: { videoMessage: quotedMsg } };
            const buffer = await baixarMidia(fakeMsg, sock);
            if (!buffer) return sock.sendMessage(from, { text: "❌ Não consegui baixar o vídeo." });

            try {
                const sticker = await videoToSticker(buffer);
                if (sticker.length > 1024 * 1024) {
                    return sock.sendMessage(from, { text: "❌ Vídeo muito pesado. Tente um mais curto." });
                }
                await sock.sendMessage(from, { sticker });
                return true;
            } catch (e) {
                console.error('Erro fig vídeo quoted:', e);
                return sock.sendMessage(from, { text: "❌ Erro ao criar figurinha de vídeo." });
            }
        }

        // CASO 5: Respondeu a uma figurinha (transforma de volta em imagem)
        if (quotedType === 'stickerMessage' && quotedMsg) {
            const fakeMsg = { ...msg, message: { stickerMessage: quotedMsg } };
            const buffer = await baixarMidia(fakeMsg, sock);
            if (!buffer) return sock.sendMessage(from, { text: "❌ Não consegui baixar a figurinha." });

            try {
                // Converte WebP de volta para PNG
                const imgBuffer = await sharp(buffer).png().toBuffer();
                await sock.sendMessage(from, { image: imgBuffer, caption: "🖼️ Figurinha convertida em imagem!" });
                return true;
            } catch (e) {
                return sock.sendMessage(from, { text: "❌ Erro ao converter figurinha." });
            }
        }


        return sock.sendMessage(from, { text: "🖼️ *COMO USAR:*\n\n1️⃣ Envie uma *imagem* com legenda *.fig*\n2️⃣ Envie um *vídeo* com legenda *.fig*\n3️⃣ *Responda* uma imagem/vídeo com *.fig*" });
    }

    // ==========================================
    // 🎨 EFEITOS DE IMAGEM
    // ==========================================

    // Pega o buffer de imagem (do próprio msg ou do quoted)
    async function getImageBuffer() {
        if (msgType === 'imageMessage') {
            return await baixarMidia(msg, sock);
        }
        if (quotedType === 'imageMessage' && quotedMsg) {
            const fakeMsg = { ...msg, message: { imageMessage: quotedMsg } };
            return await baixarMidia(fakeMsg, sock);
        }
        return null;
    }

    // 🌫️ BLUR
    if (command === 'blur') {
        const buffer = await getImageBuffer();
        if (!buffer) return sock.sendMessage(from, { text: "❌ Responda ou envie uma *imagem* com *.blur*" });

        try {
            const result = await sharp(buffer).blur(15).toBuffer();
            await sock.sendMessage(from, { image: result, caption: "🌫️ Imagem com blur aplicado!" });
            return true;
        } catch (e) {
            return sock.sendMessage(from, { text: "❌ Erro ao aplicar blur." });
        }
    }

    // 🔄 INVERTER CORES (negativo)
    if (command === 'inverter' || command === 'negativo') {
        const buffer = await getImageBuffer();
        if (!buffer) return sock.sendMessage(from, { text: "❌ Responda ou envie uma *imagem* com *.inverter*" });

        try {
            const result = await sharp(buffer).negate({ alpha: false }).toBuffer();
            await sock.sendMessage(from, { image: result, caption: "🔄 Cores invertidas!" });
            return true;
        } catch (e) {
            return sock.sendMessage(from, { text: "❌ Erro ao inverter cores." });
        }
    }

    // ⬛ PRETO E BRANCO
    if (command === 'cinza' || command === 'pb' || command === 'bw') {
        const buffer = await getImageBuffer();
        if (!buffer) return sock.sendMessage(from, { text: "❌ Responda ou envie uma *imagem* com *.cinza*" });

        try {
            const result = await sharp(buffer).grayscale().toBuffer();
            await sock.sendMessage(from, { image: result, caption: "⬛ Preto e branco aplicado!" });
            return true;
        } catch (e) {
            return sock.sendMessage(from, { text: "❌ Erro ao converter em P&B." });
        }
    }

    // 🪞 ESPELHAR
    if (command === 'espelhar' || command === 'flip') {
        const buffer = await getImageBuffer();
        if (!buffer) return sock.sendMessage(from, { text: "❌ Responda ou envie uma *imagem* com *.espelhar*" });

        try {
            const result = await sharp(buffer).flop().toBuffer();  // flop = horizontal flip
            await sock.sendMessage(from, { image: result, caption: "🪞 Imagem espelhada!" });
            return true;
        } catch (e) {
            return sock.sendMessage(from, { text: "❌ Erro ao espelhar imagem." });
        }
    }

    // 🔃 ROTACIONAR
    if (command === 'girar' || command === 'rotacionar') {
        const graus = args[0] === undefined ? 90 : Number(args[0]);
        if (!Number.isSafeInteger(graus) || Math.abs(graus) > 3600) {
            return sock.sendMessage(from, { text: "❌ Informe um ângulo inteiro entre -3600 e 3600 graus." });
        }
        const buffer = await getImageBuffer();
        if (!buffer) return sock.sendMessage(from, { text: "❌ Responda ou envie uma *imagem* com *.girar*" });

        try {
            const result = await sharp(buffer).rotate(graus).toBuffer();
            await sock.sendMessage(from, { image: result, caption: `🔃 Girado ${graus}° graus!` });
            return true;
        } catch (e) {
            return sock.sendMessage(from, { text: "❌ Erro ao girar imagem." });
        }
    }

    // ==========================================
    // 🖼️ STICKER → IMAGEM (.toimg)
    // ==========================================
    if (command === 'toimg' || command === 'toimage' || command === 'tofoto') {
        // Pega sticker do quoted
        if (quotedType !== 'stickerMessage' || !quotedMsg) {
            return sock.sendMessage(from, { text: "🖼️ *Responda uma figurinha* com *.toimg* pra converter em imagem!" });
        }

        const fakeMsg = { ...msg, message: { stickerMessage: quotedMsg } };
        const buffer = await baixarMidia(fakeMsg, sock);
        if (!buffer) return sock.sendMessage(from, { text: "❌ Não consegui baixar a figurinha." });

        try {
            const imgBuffer = await sharp(buffer).png().toBuffer();
            await sock.sendMessage(from, { image: imgBuffer, caption: "🖼️ Figurinha convertida em imagem!" });
            return true;
        } catch (e) {
            console.error('Erro toimg:', e.message);
            return sock.sendMessage(from, { text: "❌ Erro ao converter figurinha em imagem." });
        }
    }

    // ==========================================
    // 🎬 STICKER ANIMADO → VÍDEO / GIF (.tovid / .togif)
    // ==========================================
    if (command === 'tovid' || command === 'tovideo' || command === 'togif') {
        const isGif = command === 'togif';

        if (quotedType !== 'stickerMessage' || !quotedMsg) {
            return sock.sendMessage(from, { text: `🎬 *Responda uma figurinha animada* com *.${command}* pra converter!` });
        }

        const fakeMsg = { ...msg, message: { stickerMessage: quotedMsg } };
        const buffer = await baixarMidia(fakeMsg, sock);
        if (!buffer) return sock.sendMessage(from, { text: "❌ Não consegui baixar a figurinha." });

        // Detecta se é animada via header ANIM
        const isAnimated = buffer.toString('hex').includes('414e494d');

        if (!isAnimated) {
            try {
                const imgBuffer = await sharp(buffer).png().toBuffer();
                await sock.sendMessage(from, { image: imgBuffer, caption: "🖼️ Essa figurinha é estática! Use *.toimg* pra converter em imagem." });
                return true;
            } catch (e) {
                return sock.sendMessage(from, { text: "❌ Erro ao processar figurinha." });
            }
        }

        // É animada — Pipeline: Sharp (WebP→GIF) → FFmpeg (GIF→MP4)
        await sock.sendMessage(from, { react: { text: "⏳", key: msg.key } });

        const gifPath = path.join(TMP_DIR, `stk_gif_${Date.now()}.gif`);
        const mp4Path = path.join(TMP_DIR, `stk_mp4_${Date.now()}.mp4`);

        try {
            // PASSO 1: Detecta a área de conteúdo (remove padding transparente/branco da fig)
            let cropOptions = null;
            try {
                const trimResult = await sharp(buffer)
                    .trim({ threshold: 30 })
                    .toBuffer({ resolveWithObject: true });

                const tLeft = Math.abs(trimResult.info.trimOffsetLeft || 0);
                const tTop = Math.abs(trimResult.info.trimOffsetTop || 0);
                const tWidth = trimResult.info.width;
                const tHeight = trimResult.info.height;

                // Só aplica crop se detectou padding real (conteúdo menor que o quadro)
                if (tWidth > 10 && tHeight > 10 && (tLeft > 0 || tTop > 0)) {
                    cropOptions = { left: tLeft, top: tTop, width: tWidth, height: tHeight };
                }
            } catch (trimErr) {
                console.log('⚠️ Trim detection falhou, segue sem crop:', trimErr.message);
            }

            // PASSO 2: sharp converte WebP animado → GIF, com crop se detectado
            let sharpPipeline = sharp(buffer, { animated: true });
            if (cropOptions) {
                sharpPipeline = sharpPipeline.extract(cropOptions);
            }
            const gifBuffer = await sharpPipeline.gif().toBuffer();

            fs.writeFileSync(gifPath, gifBuffer);

            // PASSO 2: ffmpeg converte GIF → MP4 (GIF é universalmente suportado)
            await new Promise((resolve, reject) => {
                ffmpeg(gifPath)
                    .inputOptions(['-y'])
                    .addOutputOptions([
                        '-movflags', 'faststart',
                        '-pix_fmt', 'yuv420p',
                        '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
                        '-c:v', 'libx264',
                        '-preset', 'ultrafast',
                        '-crf', '20'
                    ])
                    .toFormat('mp4')
                    .save(mp4Path)
                    .on('end', resolve)
                    .on('error', (err) => {
                        console.error('FFmpeg GIF→MP4 erro:', err.message);
                        reject(err);
                    });
            });

            const videoBuffer = fs.readFileSync(mp4Path);
            await sock.sendMessage(from, {
                video: videoBuffer,
                gifPlayback: isGif,
                caption: isGif ? "🎬 Figurinha convertida em GIF!" : "🎬 Figurinha convertida em vídeo!"
            });
            await sock.sendMessage(from, { react: { text: "🎬", key: msg.key } });
            return true;
        } catch (e) {
            console.error('Erro tovid pipeline:', e.message);
            // Fallback: tenta mandar o GIF direto se existir
            if (fs.existsSync(gifPath)) {
                try {
                    const gifBuf = fs.readFileSync(gifPath);
                    await sock.sendMessage(from, {
                        video: gifBuf,
                        gifPlayback: isGif,
                        caption: "🎬 Figurinha convertida! (Fallback)"
                    });
                    return true;
                } catch (e2) { /* ignora */ }
            }
            // Último recurso: primeiro frame como imagem
            try {
                const imgBuffer = await sharp(buffer).png().toBuffer();
                await sock.sendMessage(from, { image: imgBuffer, caption: "⚠️ Não rolou converter pra vídeo, mas aqui tá o primeiro frame!" });
                return true;
            } catch (e3) {
                return sock.sendMessage(from, { text: "❌ Erro ao converter figurinha animada." });
            }
        } finally {
            if (fs.existsSync(gifPath)) fs.unlinkSync(gifPath);
            if (fs.existsSync(mp4Path)) fs.unlinkSync(mp4Path);
        }
    }

    // ==========================================
    // 💬 QUOTE / FRASE (.quote / .frase)
    // Foto grande P&B na esquerda, citação na direita
    // ==========================================
    if (command === 'quote' || command === 'frase' || command === 'citacao') {
        const contextInfo = msg.message?.extendedTextMessage?.contextInfo;
        if (!contextInfo || !contextInfo.quotedMessage) {
            return sock.sendMessage(from, { text: "💬 *Responda uma mensagem de texto* com *.quote* pra gerar a citação!" });
        }

        // Extrai o texto
        const qm = contextInfo.quotedMessage;
        let quoteText = qm.conversation || qm.extendedTextMessage?.text || '';
        if (!quoteText) quoteText = qm.imageMessage?.caption || qm.videoMessage?.caption || '';
        if (!quoteText) return sock.sendMessage(from, { text: "❌ Não encontrei texto nessa mensagem." });
        if (quoteText.length > 200) quoteText = quoteText.substring(0, 197) + '...';

        // Pega quem enviou
        const quotedSender = contextInfo.participant || msg.key.remoteJid;

        // Nome: se o usuário passou texto após o comando, usa como nome.
        // Se não, tenta nick do DB, depois o número.
        let customName = args.join(' ').trim();
        let senderName = quotedSender.split('@')[0];
        
        if (customName) {
            senderName = customName;
        } else if (db[quotedSender] && db[quotedSender].nome) {
            senderName = db[quotedSender].nome;
        }

        // Pega foto de perfil
        let pfpBuffer = null;
        try {
            const pfpUrl = await sock.profilePictureUrl(quotedSender, 'image');
            const axios = require('axios');
            const resp = await axios.get(pfpUrl, { responseType: 'arraybuffer' });
            pfpBuffer = Buffer.from(resp.data);
        } catch {
            pfpBuffer = null;
        }

        // Data
        const hoje = new Date();
        const dataFormatada = `${hoje.getDate().toString().padStart(2, '0')}/${(hoje.getMonth() + 1).toString().padStart(2, '0')}/${hoje.getFullYear()}`;

        try {
            const W = 1200;
            const H = 630;
            const photoW = Math.round(W * 0.42); // 42% pra foto
            const textAreaX = photoW;
            const textAreaW = W - photoW;

            function escapeXml(t) {
                return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
            }

            // Quebra texto em linhas
            const maxChars = 22;
            const words = quoteText.split(' ');
            const lines = [];
            let cur = '';
            for (const w of words) {
                if ((cur + ' ' + w).trim().length > maxChars) {
                    if (cur) lines.push(cur.trim());
                    cur = w;
                } else {
                    cur = (cur + ' ' + w).trim();
                }
            }
            if (cur) lines.push(cur.trim());
            if (lines.length > 7) {
                lines.length = 7;
                lines[6] = lines[6].substring(0, Math.max(0, lines[6].length - 3)) + '...';
            }

            // Calcula tamanho da fonte baseado no tamanho do texto
            let fontSize = 36;
            if (lines.length > 5) fontSize = 28;
            if (lines.length > 6) fontSize = 24;
            const lineH = Math.round(fontSize * 1.4);

            // Posições no lado direito
            const textCenterX = textAreaX + textAreaW / 2;
            const totalTextH = lines.length * lineH;
            const textStartY = (H / 2) - (totalTextH / 2) - 20;

            // SVG do lado direito (texto + nome + data)
            // Coloca aspas direto no texto da primeira e última linha
            const displayLines = [...lines];
            displayLines[0] = '\u201C' + displayLines[0]; // abre aspas curvas
            displayLines[displayLines.length - 1] = displayLines[displayLines.length - 1] + '\u201D'; // fecha aspas curvas

            const textSvgLines = displayLines.map((line, i) => {
                return `<text x="${textCenterX}" y="${textStartY + (i * lineH)}" font-family="Georgia, 'Times New Roman', serif" font-size="${fontSize}" fill="white" text-anchor="middle" font-style="italic">${escapeXml(line)}</text>`;
            }).join('\n');

            const nameY = textStartY + totalTextH + 50;
            const dateY = nameY + 28;

            const svgOverlay = `
                <svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
                    <!-- Texto -->
                    ${textSvgLines}

                    <!-- Nome -->
                    <text x="${textCenterX}" y="${nameY}" font-family="Arial, Helvetica, sans-serif" font-size="20" fill="rgba(255,255,255,0.85)" text-anchor="middle" font-weight="bold">${escapeXml(senderName)}</text>

                    <!-- Data -->
                    <text x="${textCenterX}" y="${dateY}" font-family="Arial, Helvetica, sans-serif" font-size="14" fill="rgba(255,255,255,0.4)" text-anchor="middle">${dataFormatada}</text>
                </svg>
            `;

            // Fundo preto puro
            const background = await sharp({
                create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 255 } }
            }).png().toBuffer();

            const composites = [];

            // Foto grande em P&B no lado esquerdo
            if (pfpBuffer) {
                const photoProcessed = await sharp(pfpBuffer)
                    .resize(photoW, H, { fit: 'cover', position: 'centre' })
                    .grayscale()
                    .png()
                    .toBuffer();

                composites.push({ input: photoProcessed, left: 0, top: 0 });

                // Gradiente de transição foto → preto (fade da foto pro fundo)
                const gradientSvg = Buffer.from(`
                    <svg width="${photoW}" height="${H}" xmlns="http://www.w3.org/2000/svg">
                        <defs>
                            <linearGradient id="fade" x1="0.6" y1="0" x2="1" y2="0">
                                <stop offset="0%" stop-color="black" stop-opacity="0"/>
                                <stop offset="100%" stop-color="black" stop-opacity="1"/>
                            </linearGradient>
                        </defs>
                        <rect width="${photoW}" height="${H}" fill="url(#fade)"/>
                    </svg>
                `);
                composites.push({ input: gradientSvg, left: 0, top: 0 });
            } else {
                // Sem foto: bloco cinza escuro com inicial
                const initial = senderName.charAt(0).toUpperCase();
                const placeholderSvg = Buffer.from(`
                    <svg width="${photoW}" height="${H}" xmlns="http://www.w3.org/2000/svg">
                        <rect width="${photoW}" height="${H}" fill="#1a1a1a"/>
                        <text x="${photoW / 2}" y="${H / 2 + 60}" font-family="Arial" font-size="180" fill="rgba(255,255,255,0.08)" text-anchor="middle" font-weight="bold">${escapeXml(initial)}</text>
                    </svg>
                `);
                composites.push({ input: placeholderSvg, left: 0, top: 0 });
            }

            // SVG overlay com texto
            composites.push({ input: Buffer.from(svgOverlay), left: 0, top: 0 });

            const result = await sharp(background)
                .composite(composites)
                .png()
                .toBuffer();

            await sock.sendMessage(from, { image: result });
            return true;

        } catch (e) {
            console.error('Erro ao gerar quote:', e);
            return sock.sendMessage(from, { text: "❌ Erro ao gerar a citação. Tente novamente." });
        }
    }

    return false;
}

module.exports = { comandosMidia };
