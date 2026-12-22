// Pequenos utilitários usados em todo o app.

export const $ = (seletor, raiz = document) => raiz.querySelector(seletor);
export const $$ = (seletor, raiz = document) => [...raiz.querySelectorAll(seletor)];

function aplicar(no, attrs) {
  if (!attrs) return;
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') no.setAttribute('class', v);
    else if (k === 'text') no.textContent = v;
    else if (k === 'html') no.innerHTML = v; // só para conteúdo do próprio curso
    else if (k === 'dataset') Object.assign(no.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') no.addEventListener(k.slice(2), v);
    else if (v === true) no.setAttribute(k, '');
    else no.setAttribute(k, v);
  }
}

function anexar(no, filhos) {
  for (const f of filhos.flat(Infinity)) {
    if (f == null || f === false || f === '') continue;
    no.append(f.nodeType ? f : document.createTextNode(String(f)));
  }
  return no;
}

/** Cria um elemento HTML: el('p', {class: 'x'}, 'texto', outroNo). */
export function el(tag, attrs, ...filhos) {
  const no = document.createElement(tag);
  aplicar(no, attrs);
  return anexar(no, filhos);
}

/** Cria um elemento SVG. */
export function svg(tag, attrs, ...filhos) {
  const no = document.createElementNS('http://www.w3.org/2000/svg', tag);
  aplicar(no, attrs);
  return anexar(no, filhos);
}

export function escapar(texto) {
  return String(texto).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Texto curto com `código` e **negrito**, já escapado, para usar em innerHTML. */
export function emLinha(texto) {
  return escapar(texto)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}

const numero = new Intl.NumberFormat('pt-BR');
export const fmtNum = n => numero.format(n);
export function fmtDec(n, casas = 2) {
  return new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }).format(n);
}
export function fmtData(ts) {
  return new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(ts));
}
export const plural = (n, um, muitos) => `${fmtNum(n)} ${n === 1 ? um : muitos}`;

export function embaralhar(lista) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Hash FNV-1a de 32 bits: estável, para ids de token e número do certificado. */
export function hash(texto) {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function semAcento(texto) {
  return String(texto).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export const espera = ms => new Promise(r => setTimeout(r, ms));

/** JSON com chaves em ordem, para comparar dois objetos. */
export function canonico(valor) {
  if (Array.isArray(valor)) return '[' + valor.map(canonico).join(',') + ']';
  if (valor && typeof valor === 'object') {
    return '{' + Object.keys(valor).sort().map(k => JSON.stringify(k) + ':' + canonico(valor[k])).join(',') + '}';
  }
  return JSON.stringify(valor ?? null);
}
