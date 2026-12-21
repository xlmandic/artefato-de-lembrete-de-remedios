// Transforma o Markdown das aulas em HTML e liga os blocos especiais:
//   > [!pulou]  > [!pratica]  > [!cuidado]  > [!termo]  > [!resumo]   notas
//   {{lab:nome}}                                                        laboratório interativo
//   {{fig:nome | legenda}}                                              figura SVG de figs/nome.svg

import { el, escapar } from './util.js';
import { montarLab } from './labs/index.js';

const ROTULOS = {
  pulou: 'O que muita gente pula',
  pratica: 'Na prática',
  cuidado: 'Cuidado',
  termo: 'Vocabulário',
  resumo: 'Em uma frase',
};

const LINGUAGENS = {
  python: 'Python', py: 'Python', js: 'JavaScript', javascript: 'JavaScript', ts: 'TypeScript',
  json: 'JSON', bash: 'Terminal', sh: 'Terminal', shell: 'Terminal', http: 'HTTP', html: 'HTML',
  css: 'CSS', text: 'Texto', txt: 'Texto', prompt: 'Prompt', xml: 'XML', sql: 'SQL', yaml: 'YAML', md: 'Markdown',
};

/** Separa um arquivo de módulo em partes. Cada parte começa numa linha "=== id". */
export function dividir(md) {
  const partes = new Map();
  const re = /^===[ \t]+(\S+)[ \t]*$/gm;
  let m, id = null, inicio = 0;
  while ((m = re.exec(md))) {
    if (id) partes.set(id, md.slice(inicio, m.index).trim());
    id = m[1];
    inicio = re.lastIndex;
  }
  if (id) partes.set(id, md.slice(inicio).trim());
  return partes;
}

const figuras = new Map();
async function pegarFigura(nome) {
  if (!figuras.has(nome)) {
    figuras.set(nome, fetch(`figs/${nome}.svg`).then(r => {
      if (!r.ok) throw new Error('figura ' + nome);
      return r.text();
    }));
  }
  return figuras.get(nome);
}

function nota(bloco) {
  const p = bloco.firstElementChild;
  if (!p || p.tagName !== 'P') return;
  const m = /^\s*\[!(\w+)\][ \t]*([^\n<]*)\n?/.exec(p.innerHTML);
  if (!m || !(m[1] in ROTULOS)) return;
  const tipo = m[1];
  p.innerHTML = p.innerHTML.slice(m[0].length);
  if (!p.textContent.trim() && !p.children.length) p.remove();
  const aside = el('aside', { class: `nota nota-${tipo}` },
    el('p', { class: 'nota-rotulo', text: m[2].trim() || ROTULOS[tipo] }));
  aside.append(...bloco.childNodes);
  bloco.replaceWith(aside);
}

function codigo(pre) {
  const code = pre.querySelector('code');
  const lang = (code?.className.match(/language-([\w-]+)/) || [])[1] || '';
  const botao = el('button', { type: 'button', text: 'Copiar' });
  botao.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(pre.textContent);
      botao.textContent = 'Copiado';
    } catch {
      botao.textContent = 'Selecione e copie';
    }
    setTimeout(() => { botao.textContent = 'Copiar'; }, 1800);
  });
  const caixa = el('div', { class: 'bloco-codigo' },
    el('header', null, el('span', { text: LINGUAGENS[lang] || (lang ? lang : 'Código') }), botao));
  pre.replaceWith(caixa);
  caixa.append(pre);
}

async function figura(alvo) {
  const nome = alvo.dataset.fig;
  const legenda = alvo.dataset.extra || '';
  const fig = el('figure', { class: 'fig' });
  alvo.replaceWith(fig);
  try {
    const texto = await pegarFigura(nome);
    const caixa = el('div', { class: 'fig-rolagem', html: texto });
    const desenho = caixa.querySelector('svg');
    if (desenho) {
      desenho.setAttribute('role', 'img');
      if (legenda && !desenho.getAttribute('aria-label')) desenho.setAttribute('aria-label', legenda);
    }
    fig.append(caixa);
  } catch {
    fig.append(el('p', { class: 'aviso', text: 'A figura não carregou. Recarregue a página para tentar de novo.' }));
  }
  if (legenda) fig.append(el('figcaption', { text: legenda }));
}

/** Devolve um <div class="texto"> pronto para entrar na página. */
export function renderizar(md, ctx = {}) {
  const caixa = el('div', { class: 'texto' });
  if (!window.marked) {
    // Sem a biblioteca de Markdown: mostra o texto cru, que continua legível.
    caixa.append(el('pre', { text: md, style: 'white-space:pre-wrap;font:inherit' }));
    return caixa;
  }
  const fonte = md.replace(/^\{\{(lab|fig):([a-z0-9-]+)(?:[ \t]*\|[ \t]*(.*?))?\}\}[ \t]*$/gm,
    (_, tipo, nome, resto = '') => `\n<div data-${tipo}="${nome}" data-extra="${escapar(resto.trim())}"></div>\n`);
  caixa.innerHTML = window.marked.parse(fonte, { gfm: true, breaks: false });

  caixa.querySelectorAll('blockquote').forEach(nota);
  caixa.querySelectorAll('pre').forEach(codigo);
  caixa.querySelectorAll('table').forEach(t => {
    if ((t.rows[0]?.cells.length || 0) >= 4) t.classList.add('larga');
    const r = el('div', { class: 'rolagem' });
    t.replaceWith(r);
    r.append(t);
  });
  caixa.querySelectorAll('div[data-fig]').forEach(figura);
  caixa.querySelectorAll('div[data-lab]').forEach(d => montarLab(d, d.dataset.lab, d.dataset.extra || '', ctx));
  return caixa;
}
