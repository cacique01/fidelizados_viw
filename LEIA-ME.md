# Plataforma Davitech TI — vitrine de demonstração (somente visualização)

Site 100% estático: sem login, sem Firebase, sem Cloudflare Worker, sem banco e sem chamadas externas (exceto as fontes do Google).
Todos os dados são fictícios e ficam em `js/demo-data.js`: nenhum dado real de empresa, cliente ou contato.

- `index.html`: área do participante (Início, Destaque, Serviços, Catálogo, Materiais, Meu XP, Ranking), com o perfil e o editor de foto
- `admin.html`: painel administrativo de demonstração (Inserir XP, Resgatar XP e Estorno XP, com quantidade livre, e moderação de fotos)
- `privacidade.html`: modelo de política de privacidade (texto fictício, sem valor jurídico)
- `guias/`: PDFs de exemplo gerados para a demonstração
- `img/`: capas e imagem de pacote em SVG, ilustrações próprias

## O que funciona na demonstração
- **Meu XP:** saldo para resgate, XP acumulado, tabela de como ganhar XP (valores de exemplo) e extrato.
- **Emblemas** pelo XP acumulado: Bronze 90, Prata 500, Ouro 1.500, Diamante 4.000 (`NIVEIS` em `js/demo-data.js`).
- **Ranking** por XP acumulado, só com o primeiro nome. A foto só aparece depois de aprovada.
- **Perfil** (clique na foto/inicial no canto superior direito): inserir foto com **editor** (arrastar, zoom, pinça), **foto ampliada** ao tocar, remover foto.
- **Painel administrativo:** as três ações usam as mesmas regras da plataforma real. Resgatar pede saldo de pelo menos 1.000 XP e não passa do saldo; Estorno pede motivo e desconta do saldo e do acumulado; limite de 200.000 XP por operação. O resultado aparece na vitrine.
- O estado (XP, extrato, fotos) fica só no navegador (localStorage). O botão "Restaurar dados da demonstração" volta ao início.

## Testar localmente
Basta dar dois cliques em `index.html` (funciona direto no navegador).

## Publicar
Arraste esta pasta no Netlify (deploy manual) ou use `npx wrangler pages deploy .` no Cloudflare Pages.
Para trocar nomes, XP, faixas ou textos, edite `js/demo-data.js` (dados) e `index.html` (textos). Os pacotes do Catálogo estão em `js/app.js`.
