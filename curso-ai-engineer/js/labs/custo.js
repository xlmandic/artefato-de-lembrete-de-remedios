// Laboratório: calculadora de custo de uma aplicação que chama um modelo por API.

import { el, fmtNum, fmtDec } from '../util.js';
import { cabecalho, campo } from './util.js';

// Preços de exemplo, em dólar por milhão de tokens: entrada, saída e leitura de cache.
const PORTES = [
  ['Modelo pequeno', 0.10, 0.50, 0.01],
  ['Modelo médio', 2, 10, 0.20],
  ['Modelo grande', 4, 20, 0.40],
];

const inteiro = t => Math.max(0, Number(String(t).replace(/\D/g, '')) || 0);
const decimal = t => {
  const limpo = String(t).replace(/\s/g, '');
  const n = parseFloat(limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const escrever = n => String(n).replace('.', ',');

function dinheiro(simbolo, v) {
  const casas = v === 0 ? 2 : v < 0.001 ? 5 : v < 1 ? 4 : 2;
  return `${simbolo} ${fmtDec(v, casas)}`;
}

export function montar(secao) {
  cabecalho(secao, 'Calculadora de custo', 'Simulação');
  secao.append(el('p', { text: 'Pela API, paga-se por token que entra e por token que sai. Mude os números e veja quanto dá por chamada, por dia e por mês.' }));

  const num = { inputmode: 'numeric', autocomplete: 'off' };
  const dec = { inputmode: 'decimal', autocomplete: 'off' };
  const c = {
    entrada: campo('Tokens de entrada por chamada', 'text', { ...num, value: '2.000' }),
    saida: campo('Tokens de saída por chamada', 'text', { ...num, value: '500' }),
    chamadas: campo('Chamadas por dia', 'text', { ...num, value: '200' }),
    pEntrada: campo('Preço da entrada (US$ por milhão)', 'text', { ...dec, value: '2' }),
    pSaida: campo('Preço da saída (US$ por milhão)', 'text', { ...dec, value: '10' }),
    cache: campo('Parte da entrada lida do cache (%)', 'text', { ...num, value: '0' }),
    pCache: campo('Preço da leitura de cache (US$ por milhão)', 'text', { ...dec, value: '0,20' }),
    cambio: campo('Câmbio (R$ por US$)', 'text', { ...dec, value: '5,50' }),
  };

  const saida = {
    chamada: [el('dd'), el('span', { class: 'custo-real' })],
    dia: [el('dd'), el('span', { class: 'custo-real' })],
    mes: [el('dd'), el('span', { class: 'custo-real' })],
  };
  const leitura = el('p', { class: 'sim-leitura', 'aria-live': 'polite' });

  const atalhos = PORTES.map(([nome, e, s, k]) => {
    const b = el('button', { type: 'button', class: 'lab-chip', 'aria-pressed': 'false', text: `${nome}: ${escrever(e.toFixed(e < 1 ? 2 : 0))} e ${escrever(s.toFixed(s < 1 ? 2 : 0))}` });
    b.addEventListener('click', () => {
      c.pEntrada.campo.value = escrever(e.toFixed(e < 1 ? 2 : 0));
      c.pSaida.campo.value = escrever(s.toFixed(s < 1 ? 2 : 0));
      c.pCache.campo.value = escrever(k.toFixed(2));
      calcular();
    });
    return b;
  });

  function calcular() {
    const entrada = inteiro(c.entrada.campo.value);
    const tokensSaida = inteiro(c.saida.campo.value);
    const chamadas = inteiro(c.chamadas.campo.value);
    const pE = decimal(c.pEntrada.campo.value);
    const pS = decimal(c.pSaida.campo.value);
    const pC = decimal(c.pCache.campo.value);
    const fatia = Math.min(100, inteiro(c.cache.campo.value)) / 100;
    const cambio = decimal(c.cambio.campo.value);

    const custoEntrada = entrada * (1 - fatia) * pE / 1e6;
    const custoCache = entrada * fatia * pC / 1e6;
    const custoSaida = tokensSaida * pS / 1e6;
    const porChamada = custoEntrada + custoCache + custoSaida;
    const porDia = porChamada * chamadas;
    const porMes = porDia * 30;

    for (const [chave, v] of [['chamada', porChamada], ['dia', porDia], ['mes', porMes]]) {
      saida[chave][0].textContent = dinheiro('US$', v);
      saida[chave][1].textContent = dinheiro('R$', v * cambio);
    }
    PORTES.forEach(([, e, s], i) => atalhos[i].setAttribute('aria-pressed', String(e === pE && s === pS)));

    if (!porChamada) { leitura.textContent = 'Preencha os tokens e os preços para ver a conta.'; return; }
    const parteSaida = Math.round(100 * custoSaida / porChamada);
    const semCache = (entrada * pE / 1e6 + custoSaida);
    let texto = `A saída é ${fmtNum(Math.round(100 * tokensSaida / Math.max(1, entrada + tokensSaida)))}% dos tokens e ${parteSaida}% do custo de cada chamada.`;
    if (fatia > 0 && semCache > porChamada) texto += ` Com ${Math.round(fatia * 100)}% da entrada vindo do cache, a chamada fica ${Math.round(100 * (1 - porChamada / semCache))}% mais barata.`;
    leitura.textContent = texto;
  }

  for (const k of Object.values(c)) k.campo.addEventListener('input', calcular);

  const bloco = (rotulo, [dd, real]) => el('div', null, el('dt', { text: rotulo }), dd, real);
  secao.append(
    el('div', { class: 'lab-grade' }, c.entrada.caixa, c.saida.caixa, c.chamadas.caixa),
    el('p', { class: 'custo-rotulo', text: 'Preços de exemplo de dezembro de 2026, entrada e saída em dólar por milhão de tokens:' }),
    el('div', { class: 'lab-chips custo-atalhos' }, atalhos),
    el('div', { class: 'lab-grade custo-precos' }, c.pEntrada.caixa, c.pSaida.caixa, c.cache.caixa, c.pCache.caixa, c.cambio.caixa),
    el('dl', { class: 'lab-num custo-total' }, bloco('Por chamada', saida.chamada), bloco('Por dia', saida.dia), bloco('Por mês (30 dias)', saida.mes)),
    leitura,
    el('p', { class: 'lab-nota', text: 'O que foi simplificado: a conta ignora o custo de gravar o cache na primeira vez, o desconto de processamento em lote e as faixas de preço para prompts muito longos. Preço e câmbio mudam: antes de decidir, confira a página de preços do fornecedor.' }));
  calcular();
}
