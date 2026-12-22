// Laboratório: mapa de significados. Palavras de sentido parecido ficam perto umas das outras.
// As posições foram escolhidas à mão para ensinar a ideia; não saíram de um modelo.

import { el, svg, fmtDec } from '../util.js';
import { cabecalho, campo } from './util.js';
import { observarLargura, escala, navegarPorSetas } from './grafico.js';

// [termo, grupo, x, y, lado do rótulo: d direita, e esquerda, c cima, b baixo]
const TERMOS = [
  ['cachorro', 'Animais', 8, 6, 'd'], ['gato', 'Animais', 24, 11, 'd'], ['cavalo', 'Animais', 6, 16, 'd'],
  ['vaca', 'Animais', 22, 21, 'd'], ['pássaro', 'Animais', 8, 26, 'd'], ['peixe', 'Animais', 44, 13, 'c'],
  ['arroz', 'Comida', 66, 7, 'd'], ['bolo', 'Comida', 92, 11, 'e'], ['feijão', 'Comida', 74, 17, 'd'],
  ['pão', 'Comida', 62, 20, 'd'], ['queijo', 'Comida', 88, 23, 'd'], ['café', 'Comida', 72, 27, 'd'],
  ['computador', 'Tecnologia', 38, 41, 'e'], ['celular', 'Tecnologia', 55, 43, 'd'], ['internet', 'Tecnologia', 44, 48, 'e'],
  ['aplicativo', 'Tecnologia', 60, 50, 'd'], ['senha', 'Tecnologia', 40, 55, 'e'], ['programa', 'Tecnologia', 54, 56, 'd'],
  ['médico', 'Saúde', 26, 73, 'd'], ['dor', 'Saúde', 8, 75, 'd'], ['remédio', 'Saúde', 18, 79, 'd'],
  ['hospital', 'Saúde', 28, 86, 'd'], ['febre', 'Saúde', 12, 89, 'd'], ['farmácia', 'Saúde', 50, 82, 'c'],
  ['desconto', 'Dinheiro', 76, 70, 'd'], ['salário', 'Dinheiro', 92, 78, 'e'], ['preço', 'Dinheiro', 66, 80, 'b'],
  ['banco', 'Dinheiro', 94, 86, 'e'], ['imposto', 'Dinheiro', 66, 91, 'd'], ['dívida', 'Dinheiro', 84, 96, 'e'],
].map(([termo, grupo, x, y, lado]) => ({ termo, grupo, x, y, lado }));

const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const similaridade = (a, b) => Math.exp(-distancia(a, b) / 38);

function vizinhos(i, n = 4) {
  return TERMOS.map((t, j) => ({ j, t, s: similaridade(TERMOS[i], t) }))
    .filter(v => v.j !== i).sort((a, b) => b.s - a.s).slice(0, n);
}

export function montar(secao) {
  cabecalho(secao, 'Mapa de significados', 'Simulação');
  secao.append(el('p', { text: 'Cada palavra virou um ponto. Toque em uma delas, ou escolha na lista, e veja quais ficam mais perto.' }));

  let sel = TERMOS.findIndex(t => t.termo === 'remédio');
  let largura = 336;
  const grupos = [...new Set(TERMOS.map(t => t.grupo))];
  const c = campo('Palavra escolhida', 'select');
  for (const g of grupos) {
    c.campo.append(el('optgroup', { label: g }, TERMOS.map((t, i) => (t.grupo === g ? el('option', { value: String(i), text: t.termo }) : null))));
  }
  const caixa = el('div', { class: 'sim-caixa', role: 'group', 'aria-label': 'Mapa com trinta palavras agrupadas por sentido. Use as setas para trocar a palavra escolhida.' });
  const titulo = el('caption');
  const corpo = el('tbody');
  const leitura = el('p', { class: 'sim-leitura', 'aria-live': 'polite' });
  let nav = null;

  function escolher(i) {
    sel = i;
    nav?.ir(i);
    c.campo.value = String(i);
    desenhar(largura);
    const v = vizinhos(i);
    const t = TERMOS[i];
    titulo.textContent = `Vizinhos mais próximos de "${t.termo}"`;
    corpo.replaceChildren(...v.map(x => el('tr', null,
      el('td', { text: x.t.termo }), el('td', { text: fmtDec(x.s, 2) }), el('td', { text: x.t.grupo }))));
    const deFora = v.filter(x => x.t.grupo !== t.grupo);
    leitura.textContent = deFora.length
      ? `"${t.termo}" está no grupo ${t.grupo}, mas tem ${deFora.length === 1 ? 'um vizinho' : deFora.length + ' vizinhos'} de outro grupo (${deFora.map(x => x.t.termo).join(', ')}). Os sentidos se misturam nas fronteiras.`
      : `Os quatro vizinhos de "${t.termo}" são do mesmo grupo: ${t.grupo}.`;
  }

  function desenhar(w) {
    largura = w;
    const h = Math.round(Math.min(470, Math.max(430, w * 0.7)));
    const x = escala(0, 100, 10, w - 10);
    const y = escala(0, 100, 16, h - 16);
    const g = svg('svg', { class: 'sim-grafico', viewBox: `0 0 ${w} ${h}`, width: w, height: h, 'aria-hidden': 'true' });
    const perto = new Set(vizinhos(sel).map(v => v.j));
    const a = TERMOS[sel];
    for (const j of perto) g.append(svg('line', { class: 'mapa-embeddings-elo', x1: x(a.x), y1: y(a.y), x2: x(TERMOS[j].x), y2: y(TERMOS[j].y) }));
    TERMOS.forEach((t, i) => {
      const estado = i === sel ? ' escolhido' : perto.has(i) ? ' vizinho' : '';
      const px = x(t.x), py = y(t.y);
      const r = i === sel ? 6.5 : perto.has(i) ? 5.5 : 4;
      const pos = t.lado === 'e' ? { x: px - r - 5, y: py + 4, 'text-anchor': 'end' }
        : t.lado === 'c' ? { x: px, y: py - r - 5, 'text-anchor': 'middle' }
        : t.lado === 'b' ? { x: px, y: py + r + 14, 'text-anchor': 'middle' }
        : { x: px + r + 5, y: py + 4 };
      g.append(svg('g', { class: 'mapa-embeddings-termo' + estado },
        svg('circle', { class: 'mapa-embeddings-ponto', cx: px, cy: py, r }),
        svg('text', { ...pos, text: t.termo })));
    });
    // Um alvo só, do tamanho do mapa: o toque escolhe a palavra mais próxima.
    const alvo = svg('rect', { class: 'sim-alvo', x: 0, y: 0, width: w, height: h });
    alvo.addEventListener('click', e => {
      const r = g.getBoundingClientRect();
      const px = (e.clientX - r.left) * (w / r.width), py = (e.clientY - r.top) * (h / r.height);
      let melhor = sel, menor = Infinity;
      TERMOS.forEach((t, i) => {
        const d = (x(t.x) - px) ** 2 + (y(t.y) - py) ** 2;
        if (d < menor) { menor = d; melhor = i; }
      });
      if (melhor !== sel) escolher(melhor);
    });
    g.append(alvo);
    caixa.replaceChildren(g);
  }

  c.campo.addEventListener('change', () => escolher(Number(c.campo.value)));

  secao.append(
    c.caixa, caixa,
    el('ul', { class: 'sim-legenda' },
      el('li', null, svg('svg', { viewBox: '0 0 22 14', width: 22, height: 14, class: 'sim-chave', 'aria-hidden': 'true' },
        svg('g', { class: 'mapa-embeddings-termo escolhido' }, svg('circle', { class: 'mapa-embeddings-ponto', cx: 11, cy: 7, r: 5.5 }))), 'palavra escolhida'),
      el('li', null, svg('svg', { viewBox: '0 0 22 14', width: 22, height: 14, class: 'sim-chave', 'aria-hidden': 'true' },
        svg('g', { class: 'mapa-embeddings-termo vizinho' }, svg('circle', { class: 'mapa-embeddings-ponto', cx: 11, cy: 7, r: 5 }))), 'as quatro mais próximas')),
    el('div', { class: 'sim-rolagem' }, el('table', { class: 'mapa-embeddings-tabela' }, titulo,
      el('thead', null, el('tr', null, el('th', { text: 'Palavra' }), el('th', { text: 'Similaridade' }), el('th', { text: 'Grupo' }))), corpo)),
    leitura,
    el('p', { class: 'lab-nota', text: 'O que foi simplificado: este mapa tem duas dimensões e posições escolhidas à mão. Um embedding de verdade é calculado por um modelo e tem centenas ou milhares de dimensões. A similaridade vai de 0 a 1: quanto mais perto de 1, mais parecido o sentido.' }));

  nav = navegarPorSetas(caixa, () => TERMOS.length, escolher, sel);
  observarLargura(caixa, desenhar);
  escolher(sel);
}
