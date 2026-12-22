// Laboratório: treinar uma reta (dois números) para prever o preço de um imóvel pela área.

import { el, svg, fmtNum, fmtDec } from '../util.js';
import { cabecalho, campo, botao, novoId } from './util.js';
import { observarLargura, escala, navegarPorSetas, semMovimento } from './grafico.js';

// Área em m² e preço em mil reais. Dados inventados, quase em linha reta.
const IMOVEIS = [[38, 255], [45, 300], [52, 320], [60, 380], [68, 410], [75, 445], [82, 500], [90, 520], [98, 575], [110, 640], [120, 680], [135, 770]];
const media = v => v.reduce((a, b) => a + b, 0) / v.length;
const mA = media(IMOVEIS.map(p => p[0]));
const mP = media(IMOVEIS.map(p => p[1]));
const sA = Math.sqrt(media(IMOVEIS.map(p => (p[0] - mA) ** 2)));
const sP = Math.sqrt(media(IMOVEIS.map(p => (p[1] - mP) ** 2)));
const PASSADAS = 60;
const TAXA = 0.05; // tamanho do passo de cada correção

const erroDe = (peso, vies) => Math.sqrt(media(IMOVEIS.map(([a, p]) => (peso * a + vies - p) ** 2)));
const teto = v => { const base = v > 200 ? 100 : v > 50 ? 50 : 10; return Math.max(base, Math.ceil(v / base) * base); };

export function montar(secao) {
  cabecalho(secao, 'Treine uma reta', 'Simulação');
  secao.append(el('p', { text: 'Cada ponto é um imóvel vendido. A reta é o modelo: ela chuta o preço a partir da área. Ajuste os dois números à mão e depois deixe o treino fazer o mesmo.' }));

  let peso = 2, vies = 150, historico = [], treinando = false, ativo = -1, relogio = null;
  let lPontos = 336, lCurva = 336;

  const caixaPontos = el('div', { class: 'sim-caixa', role: 'group', 'aria-label': 'Gráfico de área e preço de doze imóveis, com a reta do modelo. Use as setas para percorrer os pontos.' });
  const caixaCurva = el('div', { class: 'sim-caixa treino-reta-curva-caixa', role: 'img' });
  const leitura = el('p', { class: 'sim-leitura', 'aria-live': 'polite' });
  const formula = el('p', { class: 'treino-reta-formula' });
  const cPeso = campo('Peso', 'range', { class: 'sim-controle', min: '0', max: '10', step: '0.1', value: String(peso) });
  const cVies = campo('Viés', 'range', { class: 'sim-controle', min: '-100', max: '300', step: '5', value: String(vies) });
  const ddErro = el('dd');
  const ddPassadas = el('dd');
  const corpoTabela = el('tbody');
  const btTreinar = botao('Treinar', treinar);
  const btSortear = botao('Sortear pesos de novo', sortear, 'contorno');
  const idClip = novoId('treino-reta-clip');

  function lerPonto(i) {
    const [a, p] = IMOVEIS[i];
    const previsto = peso * a + vies;
    return `${a} m²: vendido por R$ ${fmtNum(p)} mil. A reta chuta R$ ${fmtNum(Math.round(previsto))} mil e erra R$ ${fmtNum(Math.abs(Math.round(previsto - p)))} mil.`;
  }

  let nav = null;
  function ativar(i) {
    ativo = i;
    nav?.ir(i);
    leitura.textContent = lerPonto(i);
    desenharPontos(lPontos);
  }

  function desenharPontos(w) {
    lPontos = w;
    const h = Math.round(Math.min(300, Math.max(214, w * 0.62)));
    const m = { e: 40, d: 10, t: 24, b: 34 };
    const x = escala(30, 140, m.e, w - m.d);
    const y = escala(0, 900, h - m.b, m.t);
    const g = svg('svg', { class: 'sim-grafico', viewBox: `0 0 ${w} ${h}`, width: w, height: h, 'aria-hidden': 'true' });
    g.append(svg('defs', null, svg('clipPath', { id: idClip },
      svg('rect', { x: m.e, y: m.t - 6, width: w - m.e - m.d, height: h - m.t - m.b + 6 }))));
    for (const v of [200, 400, 600, 800]) {
      g.append(svg('line', { class: 'sim-grade', x1: m.e, x2: w - m.d, y1: y(v), y2: y(v) }),
        svg('text', { class: 'sim-num', x: m.e - 6, y: y(v) + 4, 'text-anchor': 'end', text: v }));
    }
    g.append(svg('line', { class: 'sim-eixo', x1: m.e, x2: w - m.d, y1: y(0), y2: y(0) }),
      svg('text', { class: 'sim-num', x: m.e - 6, y: y(0) + 4, 'text-anchor': 'end', text: '0' }));
    for (const v of [40, 60, 80, 100, 120]) g.append(svg('text', { class: 'sim-num', x: x(v), y: h - m.b + 16, 'text-anchor': 'middle', text: v }));
    g.append(svg('text', { class: 'sim-rotulo-eixo', x: 2, y: 12, text: 'preço (mil R$)' }),
      svg('text', { class: 'sim-rotulo-eixo', x: w - m.d, y: h - 3, 'text-anchor': 'end', text: 'área (m²)' }));

    const plano = svg('g', { 'clip-path': `url(#${idClip})` });
    for (const [a, p] of IMOVEIS) plano.append(svg('line', { class: 'treino-reta-erro', x1: x(a), x2: x(a), y1: y(p), y2: y(peso * a + vies) }));
    plano.append(svg('line', { class: 'treino-reta-reta', x1: x(30), y1: y(peso * 30 + vies), x2: x(140), y2: y(peso * 140 + vies) }));
    g.append(plano);
    IMOVEIS.forEach(([a, p], i) => {
      g.append(svg('circle', { class: 'treino-reta-ponto' + (i === ativo ? ' ativo' : ''), cx: x(a), cy: y(p), r: i === ativo ? 6 : 4.5 }));
    });
    // Um alvo só, do tamanho do gráfico: vale o ponto mais próximo do dedo ou do cursor.
    const alvo = svg('rect', { class: 'sim-alvo', x: 0, y: 0, width: w, height: h });
    const maisPerto = e => {
      const r = g.getBoundingClientRect();
      const px = (e.clientX - r.left) * (w / r.width), py = (e.clientY - r.top) * (h / r.height);
      let melhor = 0, menor = Infinity;
      IMOVEIS.forEach(([a, p], i) => {
        const d = (x(a) - px) ** 2 + (y(p) - py) ** 2;
        if (d < menor) { menor = d; melhor = i; }
      });
      if (melhor !== ativo) ativar(melhor);
    };
    alvo.addEventListener('pointermove', maisPerto);
    alvo.addEventListener('pointerdown', maisPerto);
    g.append(alvo);
    caixaPontos.replaceChildren(g);
  }

  function desenharCurva(w) {
    lCurva = w;
    const h = 136;
    const m = { e: 40, d: 38, t: 24, b: 32 };
    const maximo = teto(historico.length ? historico[0] : erroDe(peso, vies));
    const x = escala(0, PASSADAS, m.e, w - m.d);
    const y = escala(0, maximo, h - m.b, m.t);
    const g = svg('svg', { class: 'sim-grafico', viewBox: `0 0 ${w} ${h}`, width: w, height: h, 'aria-hidden': 'true' });
    g.append(svg('line', { class: 'sim-grade', x1: m.e, x2: w - m.d, y1: y(maximo), y2: y(maximo) }),
      svg('line', { class: 'sim-grade', x1: m.e, x2: w - m.d, y1: y(maximo / 2), y2: y(maximo / 2) }),
      svg('line', { class: 'sim-eixo', x1: m.e, x2: w - m.d, y1: y(0), y2: y(0) }));
    for (const v of [0, maximo / 2, maximo]) g.append(svg('text', { class: 'sim-num', x: m.e - 6, y: y(v) + 4, 'text-anchor': 'end', text: fmtNum(v) }));
    for (const v of [0, 20, 40, 60]) g.append(svg('text', { class: 'sim-num', x: x(v), y: h - m.b + 16, 'text-anchor': 'middle', text: v }));
    g.append(svg('text', { class: 'sim-rotulo-eixo', x: 2, y: 12, text: 'erro médio (mil R$)' }),
      svg('text', { class: 'sim-rotulo-eixo', x: w - m.d, y: h - 3, 'text-anchor': 'end', text: 'passadas' }));
    if (historico.length > 1) {
      const d = historico.map((e, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(Math.min(e, maximo)).toFixed(1)}`).join('');
      const fim = historico.length - 1;
      g.append(svg('path', { class: 'treino-reta-curva', d }),
        svg('circle', { class: 'treino-reta-ponto', cx: x(fim), cy: y(Math.min(historico[fim], maximo)), r: 4.5 }),
        svg('text', { class: 'sim-valor', x: x(fim) + 8, y: y(Math.min(historico[fim], maximo)) + 4, text: fmtNum(Math.round(historico[fim])) }));
    } else {
      g.append(svg('text', { class: 'sim-vazio', x: (m.e + w - m.d) / 2, y: (m.t + h - m.b) / 2 + 4, 'text-anchor': 'middle', text: 'Aperte Treinar para ver o erro cair.' }));
    }
    caixaCurva.replaceChildren(g);
    caixaCurva.setAttribute('aria-label', historico.length > 1
      ? `Curva do erro médio: de ${fmtNum(Math.round(historico[0]))} para ${fmtNum(Math.round(historico[historico.length - 1]))} mil reais em ${historico.length - 1} passadas.`
      : 'Curva do erro médio. Ainda sem treino.');
  }

  function atualizar() {
    const e = erroDe(peso, vies);
    cPeso.caixa.firstChild.textContent = `Peso: ${fmtDec(peso, 1)} mil reais por m²`;
    cVies.caixa.firstChild.textContent = `Viés: ${fmtNum(Math.round(vies))} mil reais`;
    cPeso.campo.setAttribute('aria-valuetext', `${fmtDec(peso, 1)} mil reais por metro quadrado`);
    cVies.campo.setAttribute('aria-valuetext', `${fmtNum(Math.round(vies))} mil reais`);
    formula.textContent = `preço = ${fmtDec(peso, 1)} × área ${vies < 0 ? '−' : '+'} ${fmtNum(Math.abs(Math.round(vies)))}`;
    ddErro.textContent = `R$ ${fmtNum(Math.round(e))} mil`;
    ddPassadas.textContent = String(Math.max(0, historico.length - 1));
    corpoTabela.replaceChildren(...IMOVEIS.map(([a, p]) => {
      const previsto = Math.round(peso * a + vies);
      return el('tr', null, el('td', { text: a }), el('td', { text: fmtNum(p) }), el('td', { text: fmtNum(previsto) }), el('td', { text: fmtNum(Math.abs(previsto - p)) }));
    }));
    if (ativo >= 0) leitura.textContent = lerPonto(ativo);
    desenharPontos(lPontos);
    desenharCurva(lCurva);
  }

  function travar(sim) {
    treinando = sim;
    for (const c of [cPeso.campo, cVies.campo, btTreinar, btSortear]) c.disabled = sim;
  }

  function treinar() {
    if (treinando) return;
    travar(true);
    // O treino trabalha com área e preço em escala padronizada, para os dois números andarem no mesmo ritmo.
    let w = peso * sA / sP;
    let b = (vies + peso * mA - mP) / sP;
    historico = [erroDe(peso, vies)];
    const passada = () => {
      let gw = 0, gb = 0;
      for (const [a, p] of IMOVEIS) {
        const xi = (a - mA) / sA, yi = (p - mP) / sP;
        const erro = w * xi + b - yi;
        gw += 2 * erro * xi;
        gb += 2 * erro;
      }
      w -= TAXA * gw / IMOVEIS.length;
      b -= TAXA * gb / IMOVEIS.length;
      peso = w * sP / sA;
      vies = mP + b * sP - peso * mA;
      historico.push(erroDe(peso, vies));
    };
    const terminar = () => {
      cPeso.campo.value = peso.toFixed(1);
      cVies.campo.value = String(Math.round(vies / 5) * 5);
      travar(false);
      ativo = -1;
      atualizar();
      leitura.textContent = `Treino concluído: em ${PASSADAS} passadas o erro médio caiu de R$ ${fmtNum(Math.round(historico[0]))} mil para R$ ${fmtNum(Math.round(historico[PASSADAS]))} mil.`;
    };
    if (semMovimento()) {
      for (let k = 0; k < PASSADAS; k++) passada();
      terminar();
      return;
    }
    let k = 0;
    const tique = () => {
      if (!secao.isConnected) { treinando = false; return; }
      passada();
      k++;
      if (k >= PASSADAS) { terminar(); return; }
      cPeso.campo.value = peso.toFixed(1);
      cVies.campo.value = String(Math.round(vies / 5) * 5);
      atualizar();
      relogio = setTimeout(tique, 45);
    };
    tique();
  }

  function sortear() {
    if (treinando) return;
    clearTimeout(relogio);
    peso = Math.round(Math.random() * 100) / 10;
    vies = Math.round((-100 + Math.random() * 400) / 5) * 5;
    historico = [];
    ativo = -1;
    leitura.textContent = '';
    cPeso.campo.value = String(peso);
    cVies.campo.value = String(vies);
    atualizar();
  }

  cPeso.campo.addEventListener('input', () => { peso = Number(cPeso.campo.value); historico = []; atualizar(); });
  cVies.campo.addEventListener('input', () => { vies = Number(cVies.campo.value); historico = []; atualizar(); });

  const chave = (classe, texto) => el('li', null,
    svg('svg', { viewBox: '0 0 22 12', width: 22, height: 12, 'aria-hidden': 'true', class: 'sim-chave' },
      classe === 'treino-reta-ponto' ? svg('circle', { class: classe, cx: 11, cy: 6, r: 4.5 })
        : svg('line', { class: classe, x1: 1, x2: 21, y1: 6, y2: 6 })),
    texto);

  secao.append(
    caixaPontos,
    el('ul', { class: 'sim-legenda' },
      chave('treino-reta-ponto', 'imóvel vendido'),
      chave('treino-reta-reta', 'reta do modelo'),
      chave('treino-reta-erro', 'erro em cada imóvel')),
    leitura,
    formula,
    el('div', { class: 'lab-grade' }, cPeso.caixa, cVies.caixa),
    el('dl', { class: 'lab-num' },
      el('div', null, el('dt', { text: 'Erro médio da reta' }), ddErro),
      el('div', null, el('dt', { text: 'Passadas de treino' }), ddPassadas)),
    el('div', { class: 'acoes' }, btTreinar, btSortear),
    caixaCurva,
    el('details', { class: 'sim-detalhes' },
      el('summary', { text: 'Ver os dados em tabela' }),
      el('table', null,
        el('thead', null, el('tr', null, el('th', { text: 'Área (m²)' }), el('th', { text: 'Preço' }), el('th', { text: 'Chute da reta' }), el('th', { text: 'Erro' }))),
        corpoTabela),
      el('p', { class: 'lab-nota', text: 'Preço, chute e erro em mil reais.' })),
    el('p', { class: 'lab-nota', text: 'O que foi simplificado: aqui o modelo tem dois números para ajustar e doze exemplos inventados. Um LLM ajusta bilhões de números com o mesmo ciclo de chutar, medir o erro e corrigir. O erro mostrado é a raiz do erro quadrático médio.' }));

  nav = navegarPorSetas(caixaPontos, () => IMOVEIS.length, ativar);
  observarLargura(caixaPontos, desenharPontos);
  observarLargura(caixaCurva, desenharCurva);
  atualizar();
}
