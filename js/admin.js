(function () {
const D = window.DEMO;

// VERSÃO DEMONSTRATIVA: nada é enviado a servidor. As regras de XP são as mesmas da plataforma real
// (Inserir XP, Resgatar XP, Estorno XP) e o resultado fica só neste navegador, para você ver na vitrine.
const $ = (id) => document.getElementById(id);
const form = $("admin-points-form");
const phoneInput = $("customer-phone");
const operacao = $("xp-operacao");
const quantidadeInput = $("xp-quantidade");
const motivoInput = $("points-reason");
const resumo = $("admin-resumo");
const feedback = $("admin-feedback");
const submitButton = $("admin-submit");
const fmt = D.fmt;

const ROTULO_BOTAO = { inserir: "Inserir XP", resgatar: "Resgatar XP", estorno: "Estornar XP" };

phoneInput.addEventListener("input", (event) => {
  const d = event.target.value.replace(/\D/g, "").slice(0, 11);
  event.target.value = d.length > 7 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
});

function quantidade() {
  const xp = Number(quantidadeInput.value);
  return Number.isSafeInteger(xp) && xp > 0 ? xp : 0;
}
function atualizarOperacao() {
  const op = operacao.value;
  $("motivo-dica").textContent = op === "estorno" ? "(obrigatório; o participante vê no extrato dele)" : "(opcional; o participante vê no extrato dele)";
  submitButton.innerHTML = `${ROTULO_BOTAO[op]} <span aria-hidden="true">→</span>`;
  atualizarResumo();
}
function atualizarResumo() {
  const xp = quantidade();
  const op = operacao.value;
  resumo.textContent = !xp ? "" :
    op === "inserir" ? `Soma ${fmt(xp)} XP ao saldo e ao acumulado.` :
    op === "resgatar" ? `Desconta ${fmt(xp)} XP do saldo (o acumulado e o emblema não mudam).` :
    `Desconta ${fmt(xp)} XP do saldo e do acumulado.`;
}
operacao.addEventListener("change", atualizarOperacao);
quantidadeInput.addEventListener("input", atualizarResumo);

function celula(tr, texto, classe) {
  const td = document.createElement("td");
  td.textContent = texto;
  if (classe) td.className = classe;
  tr.append(td);
}
const formatarTelefone = (t) => (t.length === 11 ? `(${t.slice(0, 2)}) ${t.slice(2, 7)}-${t.slice(7)}` : t);

function desenharTabelas() {
  const corpoClientes = $("demo-clientes");
  corpoClientes.replaceChildren();
  for (const c of D.estado.clientes) {
    const tr = document.createElement("tr");
    tr.dataset.telefone = c.telefone;
    celula(tr, c.nome);
    celula(tr, formatarTelefone(c.telefone));
    celula(tr, fmt(c.saldo));
    celula(tr, fmt(c.total));
    celula(tr, c.ativo ? "Ativo" : "Desativado");
    corpoClientes.append(tr);
  }

  const todas = [];
  for (const c of D.estado.clientes) for (const m of c.extrato) todas.push({ ...m, nome: c.nome });
  todas.sort((a, b) => new Date(b.em) - new Date(a.em));
  const corpoMov = $("demo-movimentacoes");
  corpoMov.replaceChildren();
  for (const m of todas.slice(0, 12)) {
    const tr = document.createElement("tr");
    celula(tr, new Date(m.em).toLocaleDateString("pt-BR"));
    celula(tr, m.nome);
    celula(tr, `${m.quantidade >= 0 ? "+" : "−"}${fmt(Math.abs(m.quantidade))}`, m.quantidade >= 0 ? "mais" : "menos");
    celula(tr, m.motivo);
    corpoMov.append(tr);
  }
}

$("demo-clientes").addEventListener("click", (e) => {
  const linha = e.target.closest("tr[data-telefone]");
  if (!linha) return;
  phoneInput.value = formatarTelefone(linha.dataset.telefone);
  quantidadeInput.focus();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  feedback.className = "admin-feedback";
  feedback.textContent = "";
  const op = operacao.value;
  const xp = quantidade();
  const r = D.lancar(op, phoneInput.value, xp, motivoInput.value);
  if (!r.ok) {
    feedback.textContent = r.erro;
    feedback.classList.add("is-error");
    return;
  }
  feedback.textContent = `${r.nome}: saldo de ${fmt(r.saldoAnterior)} para ${fmt(r.saldoNovo)} XP (acumulado: ${fmt(r.xpAcumulado)} XP).`;
  feedback.classList.add("is-success");
  quantidadeInput.value = "";
  motivoInput.value = "";
  atualizarResumo();
  desenharTabelas();
});

// ───────── moderação de fotos ─────────
const fotosFeedback = $("fotos-feedback");
const fotosLista = $("fotos-lista");

function avisoFotos(texto, tipo) {
  fotosFeedback.textContent = texto;
  fotosFeedback.className = "admin-feedback" + (tipo ? ` is-${tipo}` : "");
}

function cartaoFoto(c) {
  const item = document.createElement("li");
  item.className = "admin-foto";
  const img = document.createElement("img");
  img.alt = `Foto enviada por ${c.nome}`;
  img.draggable = false;
  img.src = c.foto;
  const info = document.createElement("div");
  info.className = "admin-foto-info";
  const nome = document.createElement("strong");
  nome.textContent = c.nome;
  const tel = document.createElement("span");
  tel.textContent = formatarTelefone(c.telefone);
  const botoes = document.createElement("div");
  botoes.className = "admin-foto-botoes";
  for (const [acao, rotulo] of [["aprovar", "Aprovar"], ["recusar", "Recusar"]]) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = acao;
    b.textContent = rotulo;
    b.addEventListener("click", () => {
      D.decidirFoto(c.telefone, acao);
      desenharFotos();
      avisoFotos(acao === "aprovar" ? `Foto de ${c.nome} aprovada: já aparece no ranking.` : `Foto de ${c.nome} recusada e apagada.`, "success");
    });
    botoes.append(b);
  }
  info.append(nome, tel, botoes);
  item.append(img, info);
  return item;
}

function desenharFotos() {
  const pendentes = D.estado.clientes.filter((c) => c.foto && c.fotoStatus === "analise");
  if (!pendentes.length) {
    const vazio = document.createElement("li");
    vazio.className = "admin-foto-vazio";
    vazio.textContent = "Nenhuma foto esperando aprovação.";
    fotosLista.replaceChildren(vazio);
    return;
  }
  fotosLista.replaceChildren(...pendentes.map(cartaoFoto));
}

$("demo-restaurar").addEventListener("click", () => {
  D.restaurar();
  desenharTabelas();
  desenharFotos();
  feedback.className = "admin-feedback is-success";
  feedback.textContent = "Demonstração restaurada.";
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  D.recarregar();
  desenharTabelas();
  desenharFotos();
});

atualizarOperacao();
desenharTabelas();
desenharFotos();

})();
