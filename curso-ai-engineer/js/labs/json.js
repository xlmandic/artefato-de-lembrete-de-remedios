// Laboratório: leitor de JSON. Cada chave é um botão: ao tocar, aparecem o caminho, o tipo e o valor.

import { el } from '../util.js';
import { cabecalho, botao } from './util.js';

const DADOS = {
  pedido: 1042,
  cliente: { nome: 'Marina Souza', telefone: '(19) 99999-0000', cidade: 'Campinas' },
  itens: [
    { produto: 'Cimento 50 kg', quantidade: 10, preco: 42.5 },
    { produto: 'Areia média', quantidade: 2, preco: 149.9 },
    { produto: 'Tijolo baiano', quantidade: 500, preco: 1.2 },
  ],
  total: 1324.8,
  pago: false,
  cupom: null,
  entrega: { tipo: 'retirada', data: '2026-12-23' },
};

const DESAFIOS = [
  { pedido: 'Toque no preço do segundo item da lista.', alvo: 'itens[1].preco', certo: 'Isso. O segundo item é itens[1], porque a contagem de uma lista começa em zero.', dica: 'Dica: abra a lista itens e procure o item de número 1.' },
  { pedido: 'Encontre um valor que só pode ser verdadeiro ou falso.', alvo: 'pago', certo: 'Isso. pago é um booleano: true ou false, escrito sem aspas.', dica: 'Dica: procure um valor escrito como true ou false.' },
  { pedido: 'Encontre o campo que existe, mas está vazio.', alvo: 'cupom', certo: 'Isso. null quer dizer que o campo existe e não tem valor. É diferente de zero e de um texto vazio.', dica: 'Dica: procure o valor null.' },
];

function tipoDe(v) {
  if (v === null) return 'nulo (null)';
  if (Array.isArray(v)) return `lista (array) com ${v.length} itens`;
  if (typeof v === 'object') return `objeto com ${Object.keys(v).length} chaves`;
  if (typeof v === 'string') return 'texto (string)';
  if (typeof v === 'number') return 'número';
  return 'booleano';
}

const emJs = caminho => 'dados' + caminho.map(p => (typeof p === 'number' ? `[${p}]` : `.${p}`)).join('');
const emPython = caminho => 'dados' + caminho.map(p => (typeof p === 'number' ? `[${p}]` : `["${p}"]`)).join('');
const chaveDe = caminho => caminho.map((p, i) => (typeof p === 'number' ? `[${p}]` : (i ? '.' : '') + p)).join('');
const literal = v => JSON.stringify(v);

export function montar(secao) {
  cabecalho(secao, 'Leitor de JSON', 'Simulação');
  secao.append(el('p', { text: 'Este é o pedido de uma loja, do jeito que um programa o recebe. Toque em qualquer chave: logo abaixo dela aparecem o caminho, o tipo e o valor.' }));

  const desafio = el('p', { class: 'json-desafio' });
  const arvore = el('div', { class: 'json-arvore' });
  const detalhe = el('dl', { class: 'json-detalhe' });
  const retorno = el('p', { class: 'json-retorno' });
  const proximo = botao('Próximo desafio', avancar, 'contorno pequeno');
  const painel = el('div', { class: 'json-painel', 'aria-live': 'polite' }, detalhe, retorno, proximo);
  let etapa = 0, erros = 0, resolvido = false;
  const botoes = new Map();

  function linha(nivel, ...filhos) {
    return el('div', { class: 'json-linha', style: `padding-left:${nivel * 16}px` }, ...filhos);
  }

  function chave(rotulo, caminho, valor, indice = false) {
    const b = el('button', { type: 'button', class: 'json-chave' + (indice ? ' indice' : ''), text: rotulo, 'aria-pressed': 'false' });
    b.addEventListener('click', () => escolher(caminho, valor, b));
    botoes.set(chaveDe(caminho), b);
    return b;
  }

  function desenharValor(valor, caminho, nivel, prefixo, virgula) {
    const fim = virgula ? ',' : '';
    if (valor && typeof valor === 'object') {
      const lista = Array.isArray(valor);
      arvore.append(linha(nivel, ...prefixo, lista ? '[' : '{'));
      const entradas = lista ? valor.map((v, i) => [i, v]) : Object.entries(valor);
      entradas.forEach(([k, v], i) => {
        const filho = [...caminho, k];
        const pre = lista ? [chave(`[${k}]`, filho, v, true), ' '] : [chave(`"${k}"`, filho, v), ': '];
        desenharValor(v, filho, nivel + 1, pre, i < entradas.length - 1);
      });
      arvore.append(linha(nivel, (lista ? ']' : '}') + fim));
    } else {
      arvore.append(linha(nivel, ...prefixo, el('span', { class: 'json-valor', text: literal(valor) }), fim));
    }
  }

  function escolher(caminho, valor, origem) {
    const id = chaveDe(caminho);
    for (const [k, b] of botoes) b.setAttribute('aria-pressed', String(k === id));
    origem.closest('.json-linha').after(painel);
    const simples = !(valor && typeof valor === 'object');
    detalhe.replaceChildren(
      el('div', null, el('dt', { text: 'Em JavaScript' }), el('dd', null, el('code', { text: emJs(caminho) }))),
      el('div', null, el('dt', { text: 'Em Python' }), el('dd', null, el('code', { text: emPython(caminho) }))),
      el('div', null, el('dt', { text: 'Tipo' }), el('dd', { text: tipoDe(valor) })),
      el('div', null, el('dt', { text: 'Valor' }), el('dd', null, simples ? el('code', { text: literal(valor) }) : 'o bloco inteiro entre ' + (Array.isArray(valor) ? 'colchetes' : 'chaves'))));
    if (etapa >= DESAFIOS.length) { retorno.textContent = ''; return; }
    if (resolvido) return;
    const d = DESAFIOS[etapa];
    if (id === d.alvo) {
      resolvido = true;
      const ultimo = etapa >= DESAFIOS.length - 1;
      retorno.textContent = d.certo + (ultimo ? ' Você acabou de ler um JSON do jeito que um programa lê.' : '');
      proximo.hidden = ultimo;
      if (ultimo) { etapa++; desafio.textContent = 'Os três desafios estão resolvidos. Continue tocando nas chaves para explorar.'; }
    } else {
      erros++;
      retorno.textContent = `Ainda não é a resposta do desafio. Você tocou em ${id}, que é ${tipoDe(valor)}.${erros >= 2 ? ' ' + d.dica : ''}`;
    }
  }

  function avancar() {
    etapa++;
    erros = 0;
    resolvido = false;
    proximo.hidden = true;
    mostrarDesafio();
    retorno.textContent = desafio.textContent;
  }

  function mostrarDesafio() {
    desafio.textContent = `Desafio ${etapa + 1} de ${DESAFIOS.length}: ${DESAFIOS[etapa].pedido}`;
  }

  desenharValor(DADOS, [], 0, [], false);
  secao.append(desafio, arvore,
    el('p', { class: 'lab-nota', text: 'O que foi simplificado: o pedido é inventado e pequeno. Nas APIs de verdade a estrutura é a mesma, com mais campos e mais níveis. Os caminhos supõem que o JSON foi guardado numa variável chamada dados.' }));
  proximo.hidden = true;
  mostrarDesafio();
  // Abre com uma chave já escolhida, para mostrar o que o toque faz.
  escolher(['cliente', 'nome'], DADOS.cliente.nome, botoes.get('cliente.nome'));
  retorno.textContent = '';
  erros = 0;
}
