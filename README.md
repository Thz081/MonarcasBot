# MonarcasBot

Bot de RPG para WhatsApp com criação de personagens, missões, duelos, dungeons, raids e economia. Também inclui figurinhas e efeitos para mídias comuns, sorteios e dados.

## Executar

Use Node.js 22 ou mais recente. Copie `.env.example` para `.env` e preencha `NUMERO_DONO` com o identificador completo da conta proprietária do bot no WhatsApp.

```sh
npm ci
npm start
```

Faça o pareamento pelo menu **Aparelhos conectados** do WhatsApp e use `.menu` para ver os comandos. A aplicação cria a sessão em `auth_info/` e salva os dados do RPG e as permissões em `src/dados/`.

| Comando | Função |
| --- | --- |
| `.menu` | Exibir os comandos disponíveis |
| `.classe` | Escolher a classe do personagem |
| `.perfil` | Consultar status e atributos |
| `.inv` | Consultar itens |
| `.dungeon` | Entrar em uma dungeon |
| `.fig` | Converter imagem ou vídeo comum em figurinha |
| `.dado` | Rolar um dado |

O motor do RPG fica em `src/engine/`. Os comandos são organizados em `src/comandos/`. A renderização de algumas batalhas usa o serviço [Monarcas API](https://github.com/Thz081/monarcas-api).

Os comandos de mídia processam arquivos comuns. Mensagens de visualização única ficam fora desse fluxo.
