# Relatório de correções — fidelizados_viw (30/11/2026)

Arquivos alterados: `css/style.css`, `js/demo-data.js`, `js/app.js`.
Não foram alterados: `index.html`, `admin.html`, `privacidade.html`, `js/admin.js`, `css/admin.css`, `_headers`, `img/`, `guias/`.

Como foi verificado: o projeto foi aberto no Chrome (via HTTP e via `file://`), navegando por todas as abas em desktop e celular,
varrendo larguras de 320 a 1390 px em `index`, `admin` e `privacidade`, e simulando armazenamento bloqueado, estado salvo inválido,
upload de foto (JPG grande e PNG transparente) e o fluxo painel admin → vitrine. Antes das correções os problemas 1 a 3 foram reproduzidos; depois, nenhum ocorre.

## 1. Barra superior estourando a tela (CSS) — `css/style.css`, linhas 1925–1982 (bloco novo no fim do arquivo)
- **Sintoma:** em telas de ~710 a 950 px (tablet, janela estreita) a página ganhava rolagem horizontal de até 141 px; o avatar e o botão "Falar com a equipe" saíam da tela.
- **Causa:** a barra tem marca + 7 links + botão + avatar, mas o menu recolhido (hambúrguer) só entrava abaixo de 700 px.
- **Correção:** o menu recolhido passa a valer até 960 px (`@media (max-width: 960px)`). O botão "Falar com a equipe" continua visível até 700 px, como antes.
- **Também:** em celulares de 320–400 px a página estourava 7–17 px (marca + avatar largos demais e o link "Painel administrativo (demonstração)" do rodapé sem quebrar linha). Bloco `@media (max-width: 400px)`: marca um pouco menor e link do rodapé com quebra de linha.
- **Resultado:** 0 px de estouro em todas as larguras de 320 a 1390 px. Desktop (acima de 960 px) ficou idêntico pixel a pixel.

## 2. Tela quebrava com estado salvo inconsistente — `js/demo-data.js`, linhas 68–115
- **Sintoma:** erro `Cannot read properties of null (reading 'nome')`; nome, XP, extrato e foto não carregavam (e no painel admin também), e o problema ficava "preso" no navegador até limpar os dados do site.
- **Causa:** `carregar()` só conferia `versao === 1` e se `clientes` era uma lista. Um estado antigo ou incompleto no `localStorage` (sem a cliente do perfil, sem `extrato`, números inválidos) passava e derrubava o app. A mesma chave (`demo-davitech-xp-v1`) é reutilizada entre versões da demo, então quem já tinha aberto uma versão anterior podia ficar com estado incompatível.
- **Correção:** nova função `estadoValido()` confere cada cliente (nome, telefone, números inteiros, extrato em lista, foto em texto) e a existência do perfil da demonstração. Se algo estiver inválido, o estado salvo é descartado e volta o estado inicial.

## 3. XP e foto "sumiam" quando o armazenamento está bloqueado — `js/demo-data.js`, linhas 68–72 e 88–115
- **Sintoma:** em navegador embutido (Instagram/WhatsApp), modo privado ou com dados de site bloqueados, ao lançar XP ou trocar a foto e depois abrir "Meu XP" ou "Ranking", os valores voltavam ao início (reproduzido: saldo de 1.120 XP voltava a 620).
- **Causa:** o comentário do código dizia que, sem armazenamento, o estado seguiria "só em memória", mas `recarregar()` (chamado ao abrir Meu XP/Ranking) sempre relia o `localStorage`, falhava e substituía a memória pela semente.
- **Correção:** nova variável `semArmazenamento`; quando o `localStorage` falha, `recarregar()` mantém o estado que está em memória.

## 4. Compatibilidade com iPhones antigos — `js/app.js`, linhas 396 e 57
- Linha 396: `Object.hasOwn(...)` (exige Safari 15.4+) trocado por `Object.prototype.hasOwnProperty.call(...)`. Em iPhones mais antigos o Ranking não carregava.
- Linha 57: `history.pushState` agora tem `try/catch` com `location.hash` como alternativa, pois alguns navegadores embutidos bloqueiam `pushState`.

## Não alterado, mas vale conferir (publicação)
- O zip não tem arquivo de configuração do Cloudflare (`wrangler.jsonc`/`wrangler.toml`). Se o deploy é como **Worker com arquivos estáticos** conectado ao GitHub, o repositório precisa desse arquivo (com `assets.directory` e o mesmo `name` do Worker no painel). O `LEIA-ME.md` fala em Netlify ou Cloudflare **Pages**. Se o site continua quebrando já no ar mesmo após estas correções, o próximo passo é ver o log do deploy/build.
- Não consegui acessar a URL publicada (sem o endereço e com acesso externo restrito); o diagnóstico foi feito no código do zip.
