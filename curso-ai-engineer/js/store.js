// Progresso do aluno.
// Fica sempre no aparelho (localStorage) e, quando o artefato oferece banco de dados,
// também na área privada de quem está vendo (data/users/<id>/), para valer em outros aparelhos.
// As duas cópias são somadas, nunca substituídas: aula concluída continua concluída e vale a melhor nota.

import { canonico, espera } from './util.js';

const CHAVE = 'curso-aie-v1';
const DOCS = ['aulas', 'quizzes', 'prova', 'diag', 'perfil', 'caderno'];

const vazio = () => ({ aulas: {}, quizzes: {}, prova: null, diag: null, perfil: null, caderno: {}, ultima: null });

let estado = vazio();
let sinc = 'local'; // local | conectando | ok | lento | erro
const ouvintes = new Set();

function lerLocal() {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (!bruto) return;
    const o = JSON.parse(bruto);
    if (o && typeof o === 'object') estado = { ...vazio(), ...o };
    if (!estado.aulas || typeof estado.aulas !== 'object') estado.aulas = {};
    if (!estado.quizzes || typeof estado.quizzes !== 'object') estado.quizzes = {};
    if (!estado.caderno || typeof estado.caderno !== 'object') estado.caderno = {};
  } catch { /* sem armazenamento local: segue em memória */ }
}

function gravarLocal() {
  try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch { /* idem */ }
}

function avisar() {
  for (const f of ouvintes) {
    try { f(); } catch (e) { console.error(e); }
  }
}

const num = v => typeof v === 'number' && Number.isFinite(v);
const notaValida = v => v && num(v.melhor) && num(v.total) && v.total > 0;

/** Documento que vai para o banco, a partir do estado local. null = nada a gravar. */
function montarDoc(nome) {
  switch (nome) {
    case 'aulas': return Object.keys(estado.aulas).length ? { feitas: { ...estado.aulas } } : null;
    case 'quizzes': return Object.keys(estado.quizzes).length ? { notas: structuredClone(estado.quizzes) } : null;
    case 'prova': return estado.prova ? { ...estado.prova } : null;
    case 'diag': return estado.diag ? structuredClone(estado.diag) : null;
    case 'perfil': return estado.perfil ? { ...estado.perfil } : null;
    case 'caderno': return Object.keys(estado.caderno).length ? { notas: structuredClone(estado.caderno) } : null;
    default: return null;
  }
}

/** Soma ao estado local o que veio do banco. Devolve true se algo mudou aqui. */
function fundir(nome, remoto) {
  let mudou = false;
  if (nome === 'aulas') {
    for (const [id, ts] of Object.entries(remoto.feitas || {})) {
      if (!num(ts)) continue;
      if (!(id in estado.aulas) || ts < estado.aulas[id]) { estado.aulas[id] = ts; mudou = true; }
    }
  } else if (nome === 'quizzes') {
    for (const [mod, v] of Object.entries(remoto.notas || {})) {
      if (!notaValida(v)) continue;
      const l = estado.quizzes[mod];
      if (!l || v.melhor / v.total > l.melhor / l.total) {
        estado.quizzes[mod] = { melhor: v.melhor, total: v.total, ts: num(v.ts) ? v.ts : Date.now() };
        mudou = true;
      }
    }
  } else if (nome === 'prova') {
    if (notaValida(remoto)) {
      const l = estado.prova;
      if (!l || remoto.melhor / remoto.total > l.melhor / l.total) {
        estado.prova = { melhor: remoto.melhor, total: remoto.total, ts: num(remoto.ts) ? remoto.ts : Date.now(), tentativas: num(remoto.tentativas) ? remoto.tentativas : 1 };
        mudou = true;
      }
    }
  } else if (nome === 'caderno') {
    for (const [mod, v] of Object.entries(remoto.notas || {})) {
      if (!v || typeof v.texto !== 'string' || !num(v.ts)) continue;
      const l = estado.caderno[mod];
      if (!l || v.ts > l.ts) { estado.caderno[mod] = { texto: v.texto, ts: v.ts }; mudou = true; }
    }
  } else if (nome === 'diag' || nome === 'perfil') {
    const l = estado[nome];
    if (num(remoto.ts) && (!l || remoto.ts > l.ts)) { estado[nome] = structuredClone(remoto); mudou = true; }
  }
  return mudou;
}

// ---- Banco de dados do artefato (quando existe) ----
let colecao = null;
let podeGravar = false;
let gravando = false;
const sujos = new Set();

function marcar(nome) {
  gravarLocal();
  avisar();
  sujos.add(nome);
  descarregar();
}

async function descarregar() {
  if (!colecao || !podeGravar || gravando) return;
  gravando = true;
  try {
    while (sujos.size && podeGravar) {
      const nome = sujos.values().next().value;
      sujos.delete(nome);
      const doc = montarDoc(nome);
      if (!doc) continue;
      try {
        await colecao.doc(nome).set(doc);
      } catch (e) {
        if (e?.code === 'unavailable') {
          await espera(700 + Math.random() * 900);
          try { await colecao.doc(nome).set(doc); continue; } catch (e2) { pararRemoto(e2); }
        } else {
          pararRemoto(e);
        }
      }
    }
  } finally {
    gravando = false;
  }
}

function pararRemoto(erro) {
  console.warn('Progresso: gravação na conta interrompida.', erro?.code || erro);
  podeGravar = false;
  sinc = 'erro';
  avisar();
}

async function conectar() {
  const claude = window.claude;
  if (!claude?.use) return;
  sinc = 'conectando';
  let db = null, user = null, uid = null;
  try {
    [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    uid = user ? await user.id() : null;
  } catch { /* trata como ausente */ }
  if (!db || !uid) { sinc = 'local'; avisar(); return; }

  try {
    colecao = db.collection('data/users/' + uid);
  } catch (e) {
    console.warn(e); sinc = 'local'; avisar(); return;
  }

  const relogio = setTimeout(() => { if (sinc === 'conectando') { sinc = 'lento'; avisar(); } }, 10000);
  const pendentes = new Set();

  colecao.onSnapshot(snap => {
    let mudou = false;
    const vistos = new Set();
    for (const d of snap.docs) {
      if (!d.exists || !DOCS.includes(d.id)) continue;
      const dados = d.data();
      if (!dados) continue;
      vistos.add(d.id);
      if (fundir(d.id, dados)) mudou = true;
      if (canonico(montarDoc(d.id)) !== canonico(dados)) pendentes.add(d.id); else pendentes.delete(d.id);
    }
    if (!snap.metadata.fromCache) {
      clearTimeout(relogio);
      for (const nome of DOCS) if (!vistos.has(nome) && montarDoc(nome)) pendentes.add(nome);
      if (sinc !== 'erro') { podeGravar = true; sinc = 'ok'; }
      for (const n of pendentes) sujos.add(n);
      pendentes.clear();
      descarregar();
      mudou = true; // atualiza o aviso de sincronização
    }
    if (mudou) { gravarLocal(); avisar(); }
  }, erro => {
    clearTimeout(relogio);
    console.warn('Progresso: sem acesso ao banco do artefato.', erro?.code);
    podeGravar = false;
    sinc = 'erro';
    avisar();
  });
}

export const store = {
  iniciar() {
    lerLocal();
    conectar();
  },
  ouvir(f) { ouvintes.add(f); return () => ouvintes.delete(f); },
  get sinc() { return sinc; },
  get estado() { return estado; },

  aulaFeita: id => id in estado.aulas,
  concluirAula(id) {
    if (id in estado.aulas) return;
    estado.aulas[id] = Date.now();
    marcar('aulas');
  },

  quiz: mod => estado.quizzes[mod] || null,
  registrarQuiz(mod, acertos, total) {
    const l = estado.quizzes[mod];
    if (l && l.melhor / l.total >= acertos / total) return;
    estado.quizzes[mod] = { melhor: acertos, total, ts: Date.now() };
    marcar('quizzes');
  },

  registrarDiag(modulos) {
    estado.diag = { ts: Date.now(), modulos };
    marcar('diag');
  },

  registrarProva(acertos, total) {
    const l = estado.prova;
    const tentativas = (l?.tentativas || 0) + 1;
    if (l && l.melhor / l.total >= acertos / total) {
      estado.prova = { ...l, tentativas };
    } else {
      estado.prova = { melhor: acertos, total, ts: Date.now(), tentativas };
    }
    marcar('prova');
  },

  registrarNome(nome) {
    estado.perfil = { ...(estado.perfil || {}), nome, ts: Date.now() };
    marcar('perfil');
  },

  nota: mod => estado.caderno[mod]?.texto || '',
  registrarNota(mod, texto) {
    if ((estado.caderno[mod]?.texto || '') === texto) return;
    estado.caderno[mod] = { texto, ts: Date.now() };
    marcar('caderno');
  },

  lembrar(rota) {
    if (estado.ultima === rota) return;
    estado.ultima = rota;
    gravarLocal();
  },
};
