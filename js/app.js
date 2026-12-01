(function () {
const D = window.DEMO;

// VITRINE DE DEMONSTRAÇÃO: sem login, sem servidor, sem API. Tudo é estático e fictício.
// O editor de foto, a foto ampliada, o XP, o extrato e o ranking funcionam no navegador, com os dados de js/demo-data.js.
const $ = (id) => document.getElementById(id);
const area = $("area");
const menuToggle = $("menu-toggle");
const topbarNav = $("topbar-nav");
const fmt = D.fmt;

// Aviso na tela (no lugar de alert, que alguns navegadores embutidos bloqueiam)
let timerAviso = 0;
function aviso(texto) {
  const el = $("demo-toast");
  el.textContent = texto;
  el.hidden = false;
  clearTimeout(timerAviso);
  timerAviso = setTimeout(() => { el.hidden = true; }, 3600);
}

function fecharMenu() {
  topbarNav.classList.remove("is-open");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Abrir menu");
  menuToggle.title = "Abrir menu";
}

function mostrarPagina(nome) {
  const pagina = document.getElementById(`page-${nome}`) ? nome : "inicio";
  document.querySelectorAll("[data-page-view]").forEach((view) => {
    view.classList.toggle("is-active", view.dataset.pageView === pagina);
  });
  topbarNav.querySelectorAll("[data-page]").forEach((link) => {
    if (link.dataset.page === pagina) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  fecharMenu();
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (pagina === "ranking") carregarRanking();
  if (pagina === "xp") carregarExtrato();
}

menuToggle.addEventListener("click", () => {
  const aberto = menuToggle.getAttribute("aria-expanded") !== "true";
  topbarNav.classList.toggle("is-open", aberto);
  menuToggle.setAttribute("aria-expanded", String(aberto));
  menuToggle.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");
  menuToggle.title = aberto ? "Fechar menu" : "Abrir menu";
});

document.addEventListener("click", (event) => {
  const link = event.target.closest("[data-page]");
  if (!link) return;
  event.preventDefault();
  const pagina = link.dataset.page;
  try { history.pushState({ page: pagina }, "", `#${pagina}`); } catch { location.hash = pagina; } // pushState pode ser bloqueado em alguns navegadores embutidos
  mostrarPagina(pagina);
});
window.addEventListener("popstate", () => mostrarPagina(location.hash.slice(1) || "inicio"));

// Materiais: [arquivo, capa, nome, descrição curta]
const MATERIAIS = [
  ["primeiros-passos.pdf", "primeiros-passos.svg", "Primeiros passos", "Guia"],
  ["boas-praticas.pdf", "boas-praticas.svg", "Boas práticas", "Guia"],
  ["como-ganhar-xp.pdf", "como-ganhar-xp.svg", "Como ganhar XP", "Guia"],
  ["perguntas-frequentes.pdf", "perguntas-frequentes.svg", "Perguntas frequentes", "Guia"],
  ["regulamento-exemplo.pdf", "regulamento-exemplo.svg", "Regulamento de exemplo", "Regulamento"],
  ["novidades-do-mes.pdf", "novidades-do-mes.svg", "Novidades do mês", "Publicação"],
];

const PRODUTOS = {
  essencial: {
    nome: "Linha Essencial",
    descricoes: ["Para começar", "Uso pessoal", "Uso em grupo", "Uso profissional"],
    pacotes: ["Start", "Básico", "Plus", "Pro"],
    precos: [19, 49, 99, 199],
  },
  plus: {
    nome: "Linha Plus",
    descricoes: ["Para começar", "Uso pessoal", "Uso em grupo", "Uso profissional", "Equipes grandes"],
    pacotes: ["Start", "Básico", "Plus", "Pro", "Max"],
    precos: [29, 69, 129, 249, 449],
  },
};
const IMAGEM_PRODUTO = "img/item.svg";
let linhaProduto = "essencial";

// ───────── emblemas, foto e perfil ─────────
const { NIVEIS, ROTULOS } = D;
const FOTO_LADO = 384; // a foto guardada tem 384x384
const FOTO_MAX = 60 * 1024; // até 60 KB

// Círculo com a foto (ou a inicial do nome) e o anel na cor do emblema.
function pintarAvatar(el, nome, nivel, foto) {
  el.dataset.nivel = nivel;
  const chave = `${nome}|${foto ? foto.length : 0}|${foto ? foto.slice(-24) : ""}`;
  if (el.dataset.chave === chave) return; // nada mudou: não pisca
  el.dataset.chave = chave;
  el.dataset.foto = foto ? "1" : "";
  const ini = document.createElement("span");
  ini.className = "avatar-ini";
  ini.textContent = (String(nome || "").trim().charAt(0) || "?").toLocaleUpperCase("pt-BR");
  el.replaceChildren(ini);
  if (!foto) return;
  const img = document.createElement("img");
  img.src = foto;
  img.alt = "";
  img.draggable = false;
  img.addEventListener("contextmenu", (e) => e.preventDefault());
  img.addEventListener("dragstart", (e) => e.preventDefault());
  el.replaceChildren(img);
}

function renderizarPerfil() {
  const c = D.perfil();
  const nome = c.nome;
  const total = c.total;
  const pontos = c.saldo;
  const nivel = D.nivelDe(total);
  const primeiro = D.primeiroNome(nome);

  $("perfil-nome").textContent = nome;
  $("perfil-pontos").textContent = fmt(pontos);
  $("xp-saldo").textContent = fmt(pontos);
  $("xp-total").textContent = fmt(total);
  for (const id of ["perfil-emblema", "perfil-emblema-chip"]) {
    $(id).dataset.nivel = nivel;
    $(id).textContent = ROTULOS[nivel];
  }
  pintarAvatar($("avatar-topo"), primeiro, nivel, c.foto);
  pintarAvatar($("avatar-grande"), primeiro, nivel, c.foto);

  // janela do perfil
  $("perfil-nome-completo").textContent = nome;
  const proxima = NIVEIS.find(([, minimo]) => total < minimo);
  const progresso = $("perfil-progresso");
  if (proxima) {
    const [proxNome, proxMin, proxRotulo] = proxima;
    const base = nivel === "nenhum" ? 0 : NIVEIS.find(([n]) => n === nivel)[1];
    progresso.dataset.nivel = proxNome;
    $("perfil-barra").style.width = `${Math.max(3, Math.round(((total - base) / (proxMin - base)) * 100))}%`;
    $("perfil-progresso-texto").textContent = `Faltam ${fmt(proxMin - total)} XP para o emblema ${proxRotulo}.`;
  } else {
    progresso.dataset.nivel = "diamante";
    $("perfil-barra").style.width = "100%";
    $("perfil-progresso-texto").textContent = "Você chegou ao emblema mais alto. Obrigado por fazer parte da comunidade!";
  }
  $("perfil-acumulado").textContent = `XP acumulado: ${fmt(total)} · seu emblema e o ranking usam o XP acumulado`;
  $("avatar-ampliar").disabled = !c.foto; // sem foto, não há o que ampliar
  $("foto-escolher").textContent = c.foto ? "Trocar foto" : "Inserir foto";
  $("foto-remover").hidden = !c.foto;

  // Estado da foto: toda foto nova fica "em análise" até a equipe aprovar (só o dono a vê nesse meio-tempo).
  const status = $("foto-status");
  status.classList.remove("is-erro", "is-ok");
  if (c.foto && c.fotoStatus === "aprovada") {
    status.textContent = "Sua foto foi aprovada e já aparece no ranking.";
    status.classList.add("is-ok");
  } else if (c.foto) {
    status.textContent = "Sua foto está em análise. Os outros participantes só a verão depois que a equipe aprovar. (Demonstração: aprove em Painel administrativo.)";
  } else if (c.fotoRecusada) {
    status.textContent = "Sua foto não foi aprovada. Envie outra: uma foto sua, sem conteúdo ofensivo.";
    status.classList.add("is-erro");
  }
  status.hidden = !(c.foto || c.fotoRecusada);
}

function abrirPerfil() {
  $("perfil-overlay").hidden = false;
  document.body.style.overflow = "hidden";
  $("perfil-fechar").focus();
}

function fecharPerfil() {
  if ($("perfil-overlay").hidden) return;
  fecharEditor();
  fecharFotoAmpliada();
  $("perfil-overlay").hidden = true;
  document.body.style.overflow = "";
  $("foto-aceite").checked = false;
  $("foto-escolher").disabled = true;
  $("foto-erro").textContent = "";
  $("avatar-btn").focus();
}

// A foto é tratada no próprio aparelho: a pessoa enquadra no editor e só o recorte quadrado é usado,
// reduzido para 384x384, em WebP (ou JPEG). Isso também apaga a localização e os dados da câmera.
async function lerImagem(arquivo) {
  if (!arquivo.type.startsWith("image/")) throw new Error("Escolha um arquivo de imagem.");
  try {
    return await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  } catch {
    try { return await createImageBitmap(arquivo); }
    catch { throw new Error("Não consegui ler essa imagem. Tente outra (JPG ou PNG)."); }
  }
}

// Desenha o recorte quadrado (centro cx,cy; lado "lado", em pixels da imagem) num canvas quadrado.
function desenharRecorte(ctx, imagem, cx, cy, lado, tamanho) {
  ctx.fillStyle = "#fff"; // PNG com fundo transparente não vira preto no JPEG
  ctx.fillRect(0, 0, tamanho, tamanho);
  ctx.drawImage(imagem, cx - lado / 2, cy - lado / 2, lado, lado, 0, 0, tamanho, tamanho);
}

async function exportarFoto(imagem, cx, cy, lado) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = FOTO_LADO;
  desenharRecorte(canvas.getContext("2d"), imagem, cx, cy, lado, FOTO_LADO);
  const gerar = (tipo, qualidade) => new Promise((resolve) => canvas.toBlob(resolve, tipo, qualidade));
  for (const [tipo, qualidade] of [["image/webp", 0.82], ["image/webp", 0.65], ["image/jpeg", 0.82], ["image/jpeg", 0.65], ["image/jpeg", 0.5], ["image/jpeg", 0.35]]) {
    const blob = await gerar(tipo, qualidade);
    if (blob && blob.type === tipo && blob.size <= FOTO_MAX) return blob;
  }
  throw new Error("Não consegui deixar essa foto pequena o bastante. Tente outra.");
}

function blobParaDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(String(leitor.result));
    leitor.onerror = () => reject(new Error("Não foi possível usar a foto."));
    leitor.readAsDataURL(blob);
  });
}

// ───────── editor: arrastar para enquadrar, aproximar com o controle, a roda do mouse ou o gesto de pinça ─────────
const ed = { imagem: null, cx: 0, cy: 0, zoom: 1, pontos: new Map(), ultimaDist: 0 };
const edLado = () => Math.min(ed.imagem.width, ed.imagem.height) / ed.zoom; // lado do recorte, em pixels da imagem

function edAjustar() {
  const lado = edLado();
  ed.cx = Math.min(Math.max(ed.cx, lado / 2), ed.imagem.width - lado / 2); // a foto sempre cobre o círculo
  ed.cy = Math.min(Math.max(ed.cy, lado / 2), ed.imagem.height - lado / 2);
}
function edDesenhar() {
  const c = $("editor-canvas");
  desenharRecorte(c.getContext("2d"), ed.imagem, ed.cx, ed.cy, edLado(), c.width);
}
function edZoom(novo) {
  ed.zoom = Math.min(4, Math.max(1, novo));
  $("editor-zoom").value = String(ed.zoom);
  edAjustar(); edDesenhar();
}

function abrirEditor(imagem) {
  ed.imagem = imagem;
  ed.cx = imagem.width / 2; ed.cy = imagem.height / 2; ed.zoom = 1;
  ed.pontos.clear();
  $("editor-zoom").value = "1";
  $("editor-erro").textContent = "";
  $("editor-ok").disabled = false;
  $("editor-ok").textContent = "Usar esta foto";
  $("editor-overlay").hidden = false;
  edDesenhar();
  $("editor-ok").focus();
}
function fecharEditor() {
  if ($("editor-overlay").hidden) return;
  $("editor-overlay").hidden = true;
  if (ed.imagem?.close) ed.imagem.close();
  ed.imagem = null;
  $("foto-escolher").focus();
}

const edArea = $("editor-area");
edArea.addEventListener("pointerdown", (e) => {
  edArea.setPointerCapture(e.pointerId);
  ed.pontos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  ed.ultimaDist = 0;
});
edArea.addEventListener("pointermove", (e) => {
  if (!ed.imagem || !ed.pontos.has(e.pointerId)) return;
  const antes = ed.pontos.get(e.pointerId);
  ed.pontos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const px = edArea.getBoundingClientRect().width;
  if (ed.pontos.size === 1) {
    const porPixel = edLado() / px; // quantos pixels da imagem cabem em cada pixel da tela
    ed.cx -= (e.clientX - antes.x) * porPixel;
    ed.cy -= (e.clientY - antes.y) * porPixel;
    edAjustar(); edDesenhar();
  } else if (ed.pontos.size === 2) {
    const [a, b] = [...ed.pontos.values()];
    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    if (ed.ultimaDist) edZoom(ed.zoom * (dist / ed.ultimaDist));
    ed.ultimaDist = dist;
  }
});
for (const tipo of ["pointerup", "pointercancel"]) {
  edArea.addEventListener(tipo, (e) => { ed.pontos.delete(e.pointerId); ed.ultimaDist = 0; });
}
edArea.addEventListener("wheel", (e) => { e.preventDefault(); if (ed.imagem) edZoom(ed.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08)); }, { passive: false });
$("editor-zoom").addEventListener("input", (e) => { if (ed.imagem) edZoom(Number(e.target.value)); });
$("editor-cancelar").addEventListener("click", fecharEditor);
$("editor-overlay").addEventListener("click", (e) => { if (e.target === e.currentTarget) fecharEditor(); });

// ───────── foto ampliada (como no WhatsApp) ─────────
function abrirFotoAmpliada() {
  const c = D.perfil();
  if (!c.foto) return;
  const img = document.createElement("img");
  img.src = c.foto;
  img.alt = "Minha foto de perfil";
  img.draggable = false;
  img.addEventListener("contextmenu", (e) => e.preventDefault());
  img.addEventListener("dragstart", (e) => e.preventDefault());
  $("viewer-img").dataset.nivel = $("avatar-grande").dataset.nivel || "nenhum";
  $("viewer-img").replaceChildren(img);
  $("viewer-legenda").textContent = $("perfil-nome-completo").textContent;
  $("viewer-overlay").hidden = false;
  $("viewer-fechar").focus();
}
function fecharFotoAmpliada() {
  if ($("viewer-overlay").hidden) return;
  $("viewer-overlay").hidden = true;
  $("viewer-img").replaceChildren();
  $("avatar-ampliar").focus();
}
$("avatar-ampliar").addEventListener("click", abrirFotoAmpliada);
$("viewer-fechar").addEventListener("click", fecharFotoAmpliada);
$("viewer-overlay").addEventListener("click", (e) => { if (e.target !== $("viewer-img").querySelector("img")) fecharFotoAmpliada(); });

$("avatar-btn").addEventListener("click", abrirPerfil);
$("perfil-fechar").addEventListener("click", fecharPerfil);
$("perfil-overlay").addEventListener("click", (e) => { if (e.target === e.currentTarget) fecharPerfil(); });
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!$("viewer-overlay").hidden) fecharFotoAmpliada();
  else if (!$("editor-overlay").hidden) fecharEditor();
  else if (!$("perfil-overlay").hidden) fecharPerfil();
  else fecharMenu();
});
$("foto-aceite").addEventListener("change", () => { $("foto-escolher").disabled = !$("foto-aceite").checked; });
$("foto-escolher").addEventListener("click", () => $("foto-arquivo").click());

$("foto-arquivo").addEventListener("change", async (e) => {
  const arquivo = e.target.files[0];
  e.target.value = ""; // permite escolher o mesmo arquivo de novo
  if (!arquivo) return;
  $("foto-erro").textContent = "";
  try {
    abrirEditor(await lerImagem(arquivo)); // nada é usado ainda: primeiro a pessoa enquadra
  } catch (err) {
    $("foto-erro").textContent = err.message || "Não foi possível abrir a foto.";
  }
});

$("editor-ok").addEventListener("click", async () => {
  if (!ed.imagem) return;
  const botao = $("editor-ok");
  botao.disabled = true;
  botao.textContent = "Salvando...";
  $("editor-erro").textContent = "";
  try {
    const blob = await exportarFoto(ed.imagem, ed.cx, ed.cy, edLado());
    D.definirFoto(await blobParaDataUrl(blob)); // na plataforma real a foto vai para o servidor; aqui fica só neste navegador
    $("foto-aceite").checked = false;
    $("foto-escolher").disabled = true;
    fecharEditor();
    renderizarPerfil();
  } catch (err) {
    $("editor-erro").textContent = err.message || "Não foi possível usar a foto.";
    botao.disabled = false;
    botao.textContent = "Usar esta foto";
  }
});

$("foto-remover").addEventListener("click", () => {
  D.removerFoto();
  renderizarPerfil();
});

$("perfil-sair").addEventListener("click", () => {
  D.restaurar();
  fecharPerfil();
  renderizarPerfil();
  carregarExtrato();
  carregarRanking();
  aviso("Demonstração restaurada: XP, extrato e fotos voltaram ao início.");
});

// ───────── ranking ─────────
function carregarRanking() {
  const feedback = $("community-ranking-feedback");
  D.recarregar();
  renderizarRanking(D.ranking());
  feedback.className = "community-ranking-feedback is-success";
}

function renderizarRanking(clientes) {
  const body = $("community-ranking-body");
  const feedback = $("community-ranking-feedback");
  body.replaceChildren();
  clientes.forEach((cliente, index) => {
    const linha = document.createElement("tr");
    const nivel = Object.prototype.hasOwnProperty.call(ROTULOS, cliente.nivel) ? cliente.nivel : "nenhum";
    const celulaPos = document.createElement("td");
    celulaPos.textContent = String(index + 1);
    const celulaNome = document.createElement("td");
    const bloco = document.createElement("div");
    bloco.className = "rank-nome";
    const avatar = document.createElement("span");
    avatar.className = "avatar avatar-mini";
    pintarAvatar(avatar, cliente.nome, nivel, cliente.foto);
    const rotuloNome = document.createElement("span");
    rotuloNome.textContent = cliente.nome;
    bloco.append(avatar, rotuloNome);
    if (nivel !== "nenhum") {
      const chip = document.createElement("span");
      chip.className = "emblema";
      chip.dataset.nivel = nivel;
      chip.textContent = ROTULOS[nivel];
      bloco.append(chip);
    }
    celulaNome.append(bloco);
    const celulaPontos = document.createElement("td");
    celulaPontos.textContent = fmt(cliente.xp);
    linha.append(celulaPos, celulaNome, celulaPontos);
    if (cliente.ehEu) linha.style.fontWeight = "800";
    body.append(linha);
  });
  feedback.textContent = `${fmt(clientes.length)} participantes no ranking (dados fictícios).`;
}

// ───────── extrato de XP (tudo via textContent) ─────────
const ROTULOS_MOV = { credito: "Ganhou", resgate: "Resgatou", estorno: "Ajuste" };
function linhaExtrato(m) {
  const item = document.createElement("li");
  const qtd = Number.isSafeInteger(m.quantidade) ? m.quantidade : 0;
  item.className = "xp-mov " + (qtd >= 0 ? "is-mais" : "is-menos");
  const texto = document.createElement("div");
  const titulo = document.createElement("strong");
  titulo.textContent = typeof m.motivo === "string" && m.motivo ? m.motivo.slice(0, 160) : (ROTULOS_MOV[m.tipo] || "Lançamento");
  const data = document.createElement("span");
  const d = new Date(m.em);
  data.textContent = Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
  texto.append(titulo, data);
  const valor = document.createElement("b");
  valor.textContent = `${qtd >= 0 ? "+" : "−"}${fmt(Math.abs(qtd))} XP`;
  item.append(texto, valor);
  return item;
}

function carregarExtrato() {
  D.recarregar();
  renderizarPerfil();
  const lista = $("xp-extrato");
  const aviso = $("xp-extrato-feedback");
  const movs = [...D.perfil().extrato].sort((a, b) => new Date(b.em) - new Date(a.em)).slice(0, 30);
  lista.replaceChildren(...movs.map(linhaExtrato));
  aviso.className = "community-ranking-feedback";
  aviso.textContent = movs.length ? "Últimos lançamentos (dados fictícios; lance mais XP pelo painel administrativo)." : "Você ainda não tem lançamentos. Suas compras e atividades aparecem aqui.";
}

// ───────── conteúdo (tudo via textContent/atributos: nada de innerHTML com dado externo) ─────────
function renderizar(c) {
  $("lote-texto").textContent = c.lote;

  const wrap = $("video-wrap");
  wrap.replaceChildren();
  const placeholder = document.createElement("div");
  placeholder.className = "preview-placeholder";
  placeholder.textContent = "▶ Aqui aparece o vídeo ou recado do mês (demonstração: nenhum vídeo configurado).";
  wrap.append(placeholder);

  for (const id of ["btn-grupo", "btn-whats", "topbar-whats", "btn-servicos"]) {
    $(id).addEventListener("click", (e) => { e.preventDefault(); aviso("Demonstração: este botão abriria o WhatsApp da Davitech TI."); });
  }

  const grid = $("pdf-grid");
  grid.replaceChildren();
  for (const [arquivo, img, nome, tipo] of MATERIAIS) {
    const a = document.createElement("a");
    a.className = "pdf-card";
    a.href = `guias/${arquivo}`;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    const im = document.createElement("img");
    im.src = `img/${img}`; im.alt = nome; im.loading = "lazy";
    const d = document.createElement("div");
    d.className = "nome";
    d.append(nome, document.createElement("br"), `${tipo} PDF`);
    a.append(im, d);
    grid.append(a);
  }

  renderizarProdutos();
}

function renderizarProdutos() {
  const grid = $("product-grid");
  const produto = PRODUTOS[linhaProduto];
  for (const botao of document.querySelectorAll("[data-product-line]")) {
    const selecionado = botao.dataset.productLine === linhaProduto;
    botao.classList.toggle("is-active", selecionado);
    botao.setAttribute("aria-pressed", String(selecionado));
  }
  grid.replaceChildren();
  produto.precos.forEach((preco, index) => {
    const card = document.createElement("article");
    card.className = "product-card";
    const imagem = document.createElement("img");
    imagem.src = IMAGEM_PRODUTO;
    imagem.alt = `Pacote ${produto.pacotes[index]} da ${produto.nome}`;
    imagem.loading = "lazy";
    const detalhes = document.createElement("div");
    detalhes.className = "product-details";
    const nome = document.createElement("h3");
    nome.textContent = `Pacote ${produto.pacotes[index]}`;
    const indicacao = document.createElement("p");
    indicacao.textContent = produto.descricoes[index];
    const valor = document.createElement("strong");
    valor.className = "product-price";
    valor.textContent = preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
    const pedido = document.createElement("a");
    pedido.className = "product-order";
    pedido.href = "#";
    pedido.textContent = "Pedir pelo WhatsApp";
    pedido.addEventListener("click", (e) => { e.preventDefault(); aviso("Demonstração: este botão abriria o WhatsApp com o pedido."); });
    detalhes.append(nome, indicacao, valor);
    card.append(imagem, detalhes, pedido);
    grid.append(card);
  });
}

for (const botao of document.querySelectorAll("[data-product-line]")) {
  botao.addEventListener("click", () => { linhaProduto = botao.dataset.productLine; renderizarProdutos(); });
}

// Quando volta para esta aba (por exemplo, depois de lançar XP no painel), atualiza os números.
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  D.recarregar();
  renderizarPerfil();
  if ($("page-xp").classList.contains("is-active")) carregarExtrato();
  if ($("page-ranking").classList.contains("is-active")) carregarRanking();
});

// Inicialização: entra direto, sem login
area.hidden = false;
const banner = document.createElement("div");
banner.className = "preview-banner";
banner.setAttribute("role", "status");
banner.append("VERSÃO DE DEMONSTRAÇÃO · dados fictícios · tente lançar XP no ");
const linkAdmin = document.createElement("a");
linkAdmin.href = "./admin.html";
linkAdmin.textContent = "painel administrativo";
banner.append(linkAdmin);
area.prepend(banner);
renderizar(D.CONTEUDO);
renderizarPerfil();
mostrarPagina(location.hash.slice(1) || "inicio");

})();
