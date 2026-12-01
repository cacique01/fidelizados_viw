// VITRINE DE DEMONSTRAÇÃO: sem servidor, sem login, sem banco. Todos os dados abaixo são FICTÍCIOS.
// Nomes, telefones, XP e fotos não pertencem a pessoas reais. O estado (XP, extrato, fotos) fica só neste navegador
// (localStorage, quando disponível) para que o painel administrativo e a área do participante conversem entre si.
// As regras de XP aqui espelham as da plataforma real: Inserir XP, Resgatar XP e Estorno XP, sempre com a quantidade digitada.
(function () {
const CHAVE = "demo-davitech-xp-v1";
const MAX_XP_OPERACAO = 200000; // trava contra erro de digitação
const RESGATE_MINIMO = 1000; // saldo mínimo para poder resgatar
const NIVEIS = [["bronze", 90, "Bronze"], ["prata", 500, "Prata"], ["ouro", 1500, "Ouro"], ["diamante", 4000, "Diamante"]];
const ROTULOS = { nenhum: "Sem emblema ainda", bronze: "Bronze", prata: "Prata", ouro: "Ouro", diamante: "Diamante" };
const TELEFONE_PERFIL = "65900000006"; // quem está "logado" na demonstração

const CONTEUDO = { lote: "Edição: DEMO01 · Novembro/2026" };

function nivelDe(total) {
  let nivel = "nenhum";
  for (const [nome, minimo] of NIVEIS) if (total >= minimo) nivel = nome;
  return nivel;
}

// Retratos ilustrados (SVG gerado aqui), só para mostrar como a foto aparece no ranking.
function retrato(fundo, pele, roupa, cabelo) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="${fundo}"/><path d="M14 120c2-26 20-38 46-38s44 12 46 38z" fill="${roupa}"/><circle cx="60" cy="52" r="22" fill="${pele}"/><path d="M37 50c0-16 10-26 23-26s23 10 23 26c-6-8-14-12-23-12s-17 4-23 12z" fill="${cabelo}"/></svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}

const FOTOS = {
  helena: retrato("#d4e6f7", "#e8b996", "#0f6fd1", "#3a2a22"),
  rafael: retrato("#d9f4fb", "#c98f66", "#0a2540", "#1f1a17"),
  tiago: retrato("#dfe8f5", "#f0c9a8", "#168bff", "#6b4a2f"),
  otavio: retrato("#e3eef8", "#b9805a", "#0d3b73", "#2a2220"),
};

const iso = (dia, mes = 11) => new Date(Date.UTC(2026, mes - 1, dia, 15, 0, 0)).toISOString();

function cliente(nome, telefone, total, saldo, opcoes = {}) {
  const extrato = [{ tipo: "credito", quantidade: total, motivo: "XP inicial da demonstração", em: iso(2) }];
  if (saldo < total) extrato.push({ tipo: "resgate", quantidade: -(total - saldo), motivo: "Resgate de brinde", em: iso(20) });
  return { nome, telefone, total, saldo, ativo: true, foto: null, fotoStatus: null, fotoRecusada: false, extrato, ...opcoes };
}

function semente() {
  const maria = cliente("Maria Demonstração", TELEFONE_PERFIL, 2120, 620);
  maria.extrato = [
    { tipo: "credito", quantidade: 1500, motivo: "Compra de R$ 150", em: iso(3, 10) },
    { tipo: "credito", quantidade: 500, motivo: "Compra de R$ 50", em: iso(14, 10) },
    { tipo: "credito", quantidade: 90, motivo: "Compra de R$ 9", em: iso(2) },
    { tipo: "credito", quantidade: 30, motivo: "Vídeo publicado", em: iso(12) },
    { tipo: "resgate", quantidade: -1500, motivo: "Resgate de brinde", em: iso(21) },
  ];
  return {
    versao: 1,
    clientes: [
      cliente("Helena Souza", "65900000001", 4200, 1200, { foto: FOTOS.helena, fotoStatus: "aprovada" }),
      cliente("Rafael Monteiro", "65900000002", 1700, 700, { foto: FOTOS.rafael, fotoStatus: "aprovada" }),
      cliente("Beatriz Lima", "65900000003", 1250, 1250),
      cliente("Joaquim Alves", "65900000004", 620, 620),
      cliente("Carla Nogueira", "65900000005", 510, 110),
      maria,
      cliente("Tiago Ferreira", "65900000007", 160, 160, { foto: FOTOS.tiago, fotoStatus: "analise" }),
      cliente("Luciana Prado", "65900000008", 120, 120, { ativo: false }),
      cliente("Otávio Ramos", "65900000009", 85, 85, { foto: FOTOS.otavio, fotoStatus: "analise" }),
      cliente("Patrícia Duarte", "65900000010", 40, 40),
    ],
  };
}

let estado = null;
// true quando o navegador bloqueia ou recusa o localStorage (modo privado, navegador embutido de app, cota cheia).
// Nesse caso o estado só existe em memória e NÃO pode ser descartado ao "recarregar" (senão o XP e a foto somem ao trocar de aba).
let semArmazenamento = false;

// Confere o formato do que veio do localStorage. Um estado antigo, editado ou incompleto (sem o perfil da demonstração,
// com cliente sem extrato, números inválidos…) fazia a página quebrar com "Cannot read properties of null".
function estadoValido(lido) {
  if (!lido || lido.versao !== 1 || !Array.isArray(lido.clientes) || !lido.clientes.length) return false;
  for (const c of lido.clientes) {
    if (!c || typeof c !== "object") return false;
    if (typeof c.nome !== "string" || typeof c.telefone !== "string") return false;
    if (!Number.isSafeInteger(c.total) || !Number.isSafeInteger(c.saldo)) return false;
    if (!Array.isArray(c.extrato)) return false;
    if (c.foto != null && typeof c.foto !== "string") return false;
  }
  return lido.clientes.some((c) => c.telefone === TELEFONE_PERFIL && c.ativo !== false); // precisa existir o perfil "logado"
}

function carregar() {
  let bruto = null;
  try {
    bruto = window.localStorage.getItem(CHAVE);
    semArmazenamento = false;
  } catch {
    semArmazenamento = true; // armazenamento bloqueado: segue com o que já está em memória
    return estado && estadoValido(estado) ? estado : semente();
  }
  if (bruto) {
    let lido = null;
    try { lido = JSON.parse(bruto); } catch { /* JSON ilegível: tratado abaixo como estado inválido */ }
    if (estadoValido(lido)) return lido;
    try { window.localStorage.removeItem(CHAVE); } catch { /* ignora */ } // descarta o estado inválido em vez de quebrar de novo no próximo acesso
  }
  return semente();
}
function salvar() {
  try { window.localStorage.setItem(CHAVE, JSON.stringify(estado)); semArmazenamento = false; }
  catch { semArmazenamento = true; /* o estado vale só nesta página */ }
}
function recarregar() {
  if (semArmazenamento && estado) return estado; // o que está em memória é a versão mais nova: não troque por uma cópia antiga/inexistente
  estado = carregar();
  return estado;
}
function restaurar() {
  estado = semente();
  try { window.localStorage.removeItem(CHAVE); } catch { /* ignora */ }
  return estado;
}
recarregar();

const dig = (t) => String(t || "").replace(/\D/g, "");
const buscar = (telefone) => estado.clientes.find((c) => c.telefone === dig(telefone)) || null;
const perfil = () => buscar(TELEFONE_PERFIL);
const fmt = (n) => Number(n).toLocaleString("pt-BR");

// Mesmas regras do servidor real (Inserir / Resgatar / Estorno). Devolve { ok, ... } ou { ok:false, erro }.
function lancar(op, telefone, xp, motivo) {
  const c = buscar(telefone);
  if (!c || !c.ativo) return { ok: false, erro: "Cliente não encontrado. Na demonstração, use um telefone da lista abaixo." };
  if (!Number.isSafeInteger(xp) || xp <= 0) return { ok: false, erro: "Informe a quantidade de XP (número inteiro maior que zero)." };
  if (xp > MAX_XP_OPERACAO) return { ok: false, erro: `Quantidade acima do limite de ${fmt(MAX_XP_OPERACAO)} XP por operação. Confira o número.` };
  motivo = String(motivo || "").trim().slice(0, 160);
  const saldoAnterior = c.saldo;
  let tipo, quantidade, texto;
  if (op === "inserir") {
    tipo = "credito"; quantidade = xp; texto = motivo || "XP inserido";
    c.saldo += xp; c.total += xp;
  } else if (op === "resgatar") {
    if (c.saldo < RESGATE_MINIMO) return { ok: false, erro: `Só dá para resgatar a partir de ${fmt(RESGATE_MINIMO)} XP de saldo. O cliente tem ${fmt(c.saldo)} XP.` };
    if (xp > c.saldo) return { ok: false, erro: `Saldo insuficiente: o cliente tem ${fmt(c.saldo)} XP e o resgate pede ${fmt(xp)} XP.` };
    tipo = "resgate"; quantidade = -xp; texto = motivo || "Resgate de brinde";
    c.saldo -= xp; // o acumulado, o emblema e o ranking não caem
  } else if (op === "estorno") {
    if (motivo.length < 3) return { ok: false, erro: "Explique o motivo do estorno." };
    if (xp > c.saldo || xp > c.total) return { ok: false, erro: `O cliente tem ${fmt(c.saldo)} XP de saldo; não dá para estornar ${fmt(xp)}.` };
    tipo = "estorno"; quantidade = -xp; texto = `Estorno: ${motivo}`;
    c.saldo -= xp; c.total -= xp;
  } else {
    return { ok: false, erro: "Ação inválida." };
  }
  c.extrato.push({ tipo, quantidade, motivo: texto, em: new Date().toISOString() });
  salvar();
  return { ok: true, nome: c.nome, saldoAnterior, saldoNovo: c.saldo, xpAcumulado: c.total, nivel: nivelDe(c.total) };
}

const primeiroNome = (nome) => String(nome || "").trim().split(/\s+/)[0] || "Participante";

// Ranking: só o primeiro nome, XP acumulado, foto só depois de aprovada.
function ranking() {
  return estado.clientes
    .filter((c) => c.ativo)
    .sort((a, b) => b.total - a.total)
    .map((c) => ({ nome: primeiroNome(c.nome), xp: c.total, nivel: nivelDe(c.total), foto: c.fotoStatus === "aprovada" ? c.foto : null, ehEu: c.telefone === TELEFONE_PERFIL }));
}

function definirFoto(dataUrl) {
  const c = perfil();
  c.foto = dataUrl; c.fotoStatus = "analise"; c.fotoRecusada = false;
  salvar();
}
function removerFoto() {
  const c = perfil();
  c.foto = null; c.fotoStatus = null;
  salvar();
}
function decidirFoto(telefone, acao) {
  const c = buscar(telefone);
  if (!c || !c.foto) return false;
  if (acao === "aprovar") c.fotoStatus = "aprovada";
  else { c.foto = null; c.fotoStatus = null; c.fotoRecusada = true; }
  salvar();
  return true;
}

window.DEMO = {
  CONTEUDO, NIVEIS, ROTULOS, MAX_XP_OPERACAO, RESGATE_MINIMO, TELEFONE_PERFIL,
  get estado() { return estado; },
  nivelDe, lancar, ranking, perfil, buscar, definirFoto, removerFoto, decidirFoto, restaurar, recarregar, primeiroNome, fmt,
};
})();
