// Laboratório: o próximo token. Candidatos com probabilidade, um controle de temperatura e o sorteio.
// Simulação: as pontuações foram inventadas para ensinar a ideia.

import { el, svg, fmtDec } from '../util.js';
import { cabecalho, campo, botao } from './util.js';
import { observarLargura, escala, barra } from './grafico.js';

const FRASE = 'Depois do almoço eu sempre tomo um';
// [token, pontuação]: quanto maior, mais o "modelo" espera essa continuação
const CANDIDATOS = [['café', 4.0], ['cafezinho', 3.1], ['cochilo', 2.6], ['sorvete', 1.9], ['suco', 1.7], ['chá', 1.5], ['remédio', 1.0], ['banho', 0.4]];

function probabilidades(temperatura) {
  const maior = Math.max(...CANDIDATOS.map(c => c[1]));
  const pesos = CANDIDATOS.map(c => Math.exp((c[1] - maior) / temperatura));
  const soma = pesos.reduce((a, b) => a + b, 0);
  return pesos.map(p => p / soma);
}

const pct = p => (p >= 0.995 ? '100%' : p < 0.005 ? 'menos de 1%' : `${Math.round(p * 100)}%`);

function sortear(probs) {
  let r = Math.random();
  for (let i = 0; i < probs.length; i++) { r -= probs[i]; if (r <= 0) return i; }
  return probs.length - 1;
}

export function montar(secao) {
  cabecalho(secao, 'O próximo token', 'Simulação');
  secao.append(el('p', { text: 'O modelo não escolhe direto uma palavra. Ele calcula a chance de cada candidata e sorteia. A temperatura decide o quanto as menos prováveis entram no sorteio.' }));

  let temperatura = 1;
  let escolhido = -1;
  let largura = 336;
  const frase = el('p', { class: 'proximo-token-frase' });
  const cT = campo('Temperatura', 'range', { class: 'sim-controle', min: '0.1', max: '2', step: '0.1', value: '1' });
  const caixa = el('div', { class: 'sim-caixa', role: 'img' });
  const leitura = el('p', { class: 'sim-leitura', 'aria-live': 'polite' });
  const contagem = el('div', { class: 'lab-fichas proximo-token-contagem' });
  const efeito = el('p', { class: 'proximo-token-efeito' });
  const corpo = el('tbody');

  function mostrarFrase() {
    frase.replaceChildren(FRASE + ' ', escolhido < 0
      ? el('span', { class: 'proximo-token-vaga', text: '?' })
      : el('strong', { class: 'proximo-token-saiu', text: CANDIDATOS[escolhido][0] }), escolhido < 0 ? '' : '.');
  }

  function desenhar(w) {
    largura = w;
    const probs = probabilidades(temperatura);
    const linha = 30, grossura = 14;
    const m = { e: 80, d: 46, t: 6, b: 26 };
    const h = m.t + CANDIDATOS.length * linha + m.b;
    const x = escala(0, 1, m.e, w - m.d);
    const g = svg('svg', { class: 'sim-grafico', viewBox: `0 0 ${w} ${h}`, width: w, height: h, 'aria-hidden': 'true' });
    for (const v of [0.5, 1]) g.append(svg('line', { class: 'sim-grade', x1: x(v), x2: x(v), y1: m.t, y2: h - m.b }));
    for (const [v, t] of [[0, '0'], [0.5, '50%'], [1, '100%']]) g.append(svg('text', { class: 'sim-num', x: x(v), y: h - 8, 'text-anchor': 'middle', text: t }));
    CANDIDATOS.forEach(([token, pontos], i) => {
      const y = m.t + i * linha;
      const larg = (x(probs[i]) - m.e);
      const no = svg('g', { class: 'proximo-token-linha' + (i === escolhido ? ' saiu' : '') },
        svg('text', { x: m.e - 8, y: y + linha / 2 + 4, 'text-anchor': 'end', text: token }),
        svg('path', { class: 'proximo-token-barra', d: barra(m.e, y + (linha - grossura) / 2, larg, grossura) }),
        svg('text', { class: 'sim-valor', x: m.e + Math.max(larg, 1.5) + 6, y: y + linha / 2 + 4, text: probs[i] < 0.005 ? '<1%' : `${Math.round(probs[i] * 100)}%` }),
        svg('rect', { class: 'sim-alvo', x: 0, y, width: w, height: linha }));
      const dizer = () => { leitura.textContent = `${token}: pontuação ${fmtDec(pontos, 1)}, chance de ${pct(probs[i])} com temperatura ${fmtDec(temperatura, 1)}.`; };
      no.addEventListener('pointerenter', dizer);
      no.addEventListener('pointerdown', dizer);
      g.append(no);
    });
    g.append(svg('line', { class: 'sim-eixo', x1: m.e, x2: m.e, y1: m.t, y2: h - m.b }));
    caixa.replaceChildren(g);
    caixa.setAttribute('aria-label', 'Chance de cada candidata: ' + CANDIDATOS.map((c, i) => `${c[0]} ${pct(probs[i])}`).join(', ') + '.');
    corpo.replaceChildren(...CANDIDATOS.map((c, i) => el('tr', null,
      el('td', { text: c[0] }), el('td', { text: fmtDec(c[1], 1) }), el('td', { text: pct(probs[i]) }))));
  }

  function descrever() {
    cT.caixa.firstChild.textContent = `Temperatura: ${fmtDec(temperatura, 1)}`;
    cT.campo.setAttribute('aria-valuetext', fmtDec(temperatura, 1));
    efeito.textContent = temperatura <= 0.3
      ? 'Temperatura baixa: a candidata mais provável ganha quase sempre. A resposta fica previsível e repetida.'
      : temperatura <= 1.2
        ? 'Temperatura média: a mais provável ganha na maioria das vezes, e as outras aparecem de vez em quando.'
        : 'Temperatura alta: as chances se espalham. Há mais variedade e mais risco de sair algo fora do esperado.';
  }

  function limparSorteio() {
    escolhido = -1;
    contagem.replaceChildren();
    contagem.hidden = true;
    mostrarFrase();
  }

  cT.campo.addEventListener('input', () => {
    temperatura = Number(cT.campo.value);
    limparSorteio();
    leitura.textContent = '';
    descrever();
    desenhar(largura);
  });

  const umaVez = botao('Sortear uma vez', () => {
    escolhido = sortear(probabilidades(temperatura));
    contagem.replaceChildren();
    contagem.hidden = true;
    mostrarFrase();
    desenhar(largura);
    leitura.textContent = `Saiu "${CANDIDATOS[escolhido][0]}". Sorteie de novo: com a mesma pergunta, a resposta pode mudar.`;
  });
  const vinteVezes = botao('Sortear 20 vezes', () => {
    const probs = probabilidades(temperatura);
    const n = CANDIDATOS.map(() => 0);
    for (let k = 0; k < 20; k++) n[sortear(probs)]++;
    escolhido = n.indexOf(Math.max(...n));
    mostrarFrase();
    desenhar(largura);
    const ordem = n.map((q, i) => [q, i]).filter(v => v[0] > 0).sort((a, b) => b[0] - a[0]);
    contagem.replaceChildren(...ordem.map(([q, i], k) => el('span', { class: 'lab-ficha' + (k % 2 ? ' alt' : '') }, CANDIDATOS[i][0], el('small', { text: `${q} ${q === 1 ? 'vez' : 'vezes'}` }))));
    contagem.hidden = false;
    leitura.textContent = ordem.length === 1
      ? `Nas 20 vezes saiu "${CANDIDATOS[ordem[0][1]][0]}".`
      : `Em 20 sorteios saíram ${ordem.length} palavras diferentes. A frase acima mostra a que mais saiu.`;
  }, 'contorno');

  secao.append(
    frase, cT.caixa, efeito, caixa,
    el('div', { class: 'acoes' }, umaVez, vinteVezes),
    contagem, leitura,
    el('details', { class: 'sim-detalhes' },
      el('summary', { text: 'Ver os números em tabela' }),
      el('table', null,
        el('thead', null, el('tr', null, el('th', { text: 'Candidata' }), el('th', { text: 'Pontuação' }), el('th', { text: 'Chance' }))),
        corpo)),
    el('p', { class: 'lab-nota', text: 'O que foi simplificado: aqui há oito candidatas com pontuações inventadas. Um modelo real calcula a chance de dezenas de milhares de tokens a cada passo. Nos modelos de raciocínio mais novos, a temperatura vem fixada pelo fornecedor, e o controle que sobra para você é o nível de esforço.' }));

  contagem.hidden = true;
  mostrarFrase();
  descrever();
  observarLargura(caixa, desenhar);
}
