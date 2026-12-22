// Laboratório: de texto solto a JSON. O Claude extrai os dados de uma frase
// e a página confere campo por campo antes de confiar na saída.

import { el } from '../util.js';
import { cabecalho, campo, botao, ligarClaude, quadroDeSaida, avisoSemClaude } from './util.js';

const FRASE = 'Comprei 3 caixas de dipirona por 12,50 cada, ontem, na Drogaria Central.';

const dois = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;

const tipoDe = v => (v === null ? 'null' : Array.isArray(v) ? 'lista'
  : ({ string: 'texto', number: 'número', boolean: 'verdadeiro ou falso', object: 'objeto' }[typeof v] || typeof v));

const ehNumero = v => typeof v === 'number' && Number.isFinite(v);

// O esquema: o que a página espera receber. Cada campo sabe conferir o próprio valor.
const veio = (v, pede) => `Veio ${tipoDe(v)}. O esquema pede ${pede}.`;
const textoCheio = v => typeof v === 'string' && v.trim() !== '';
const CAMPOS = [
  { nome: 'produto', tipo: 'texto', desc: 'Nome do item comprado',
    ok: textoCheio, erro: v => (typeof v === 'string' ? 'O texto veio vazio.' : veio(v, 'texto')) },
  { nome: 'quantidade', tipo: 'número inteiro', desc: 'Unidades compradas',
    ok: v => Number.isInteger(v) && v > 0, erro: v => (typeof v === 'number' ? 'Precisa ser um número inteiro maior que zero.' : veio(v, 'número inteiro')) },
  { nome: 'preco_unitario', tipo: 'número', desc: 'Preço de cada unidade, em reais',
    ok: v => ehNumero(v) && v >= 0, erro: v => (typeof v === 'number' ? 'Precisa ser um número maior ou igual a zero.' : veio(v, 'número')) },
  { nome: 'total', tipo: 'número', desc: 'Quantidade vezes preço unitário',
    ok: v => ehNumero(v) && v >= 0, erro: v => (typeof v === 'number' ? 'Precisa ser um número maior ou igual a zero.' : veio(v, 'número')) },
  { nome: 'loja', tipo: 'texto ou null', desc: 'Onde foi a compra',
    ok: v => v === null || textoCheio(v), erro: v => (typeof v === 'string' ? 'O texto veio vazio. Sem loja, o certo é null.' : veio(v, 'texto ou null')) },
  { nome: 'data', tipo: 'texto AAAA-MM-DD ou null', desc: 'Dia da compra',
    ok: v => v === null || (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)), erro: v => (typeof v === 'string' ? 'O texto não está no formato AAAA-MM-DD.' : veio(v, 'texto AAAA-MM-DD ou null')) },
];
const POR_NOME = Object.fromEntries(CAMPOS.map(c => [c.nome, c]));

/** Confere um valor contra o esquema. Devolve { linhas: [{campo, recebido, bom, parecer}], problemas }. */
export function conferir(valor) {
  if (valor === null || typeof valor !== 'object' || Array.isArray(valor)) {
    return { linhas: [{ campo: '(resposta inteira)', recebido: JSON.stringify(valor) ?? 'nada', bom: false, parecer: `Veio ${tipoDe(valor)}. Era para ser um objeto com os campos do esquema.` }], problemas: 1 };
  }
  const linhas = [];
  for (const c of CAMPOS) {
    if (!(c.nome in valor)) {
      linhas.push({ campo: c.nome, recebido: 'ausente', bom: false, parecer: 'Faltou este campo.' });
      continue;
    }
    const v = valor[c.nome];
    const bom = c.ok(v);
    linhas.push({ campo: c.nome, recebido: JSON.stringify(v), bom, parecer: bom ? 'Confere.' : c.erro(v) });
  }
  // Regra de negócio: a conta precisa fechar.
  const { quantidade: q, preco_unitario: p, total: t } = valor;
  if (POR_NOME.quantidade.ok(q) && POR_NOME.preco_unitario.ok(p) && POR_NOME.total.ok(t) && Math.abs(q * p - t) > 0.005) {
    const linha = linhas.find(l => l.campo === 'total');
    linha.bom = false;
    linha.parecer = `A conta não fecha: ${q} × ${p} dá ${Math.round(q * p * 100) / 100}.`;
  }
  for (const chave of Object.keys(valor)) {
    if (!(chave in POR_NOME)) {
      linhas.push({ campo: chave, recebido: JSON.stringify(valor[chave]), bom: false, parecer: 'Campo fora do esquema.' });
    }
  }
  return { linhas, problemas: linhas.filter(l => !l.bom).length };
}

const montarPrompt = (frase, hoje) => `Extraia os dados da frase abaixo e responda apenas com um objeto JSON, sem texto antes ou depois.

Campos do objeto:
- "produto": texto com o nome do item comprado
- "quantidade": número inteiro de unidades
- "preco_unitario": número com o preço de cada unidade em reais, com ponto como separador decimal
- "total": número igual a quantidade vezes preco_unitario
- "loja": texto com o nome da loja, ou null se a frase não disser
- "data": texto no formato AAAA-MM-DD com o dia da compra, ou null se a frase não disser

Hoje é ${hoje}. Se um dado não estiver na frase, use null. Não invente.

Exemplo de resposta para a frase "Paguei 2 pães de queijo a 4 reais cada na Padaria Bela Vista hoje":
{"produto": "pão de queijo", "quantidade": 2, "preco_unitario": 4, "total": 8, "loja": "Padaria Bela Vista", "data": "${hoje}"}

<frase>
${frase}
</frase>`;

export function montar(secao) {
  cabecalho(secao, 'De texto solto a JSON', 'Ao vivo com o Claude');
  secao.append(el('p', { text: 'Um programa não consegue usar uma frase solta. Aqui o Claude transforma a frase em JSON, e a página confere campo por campo antes de confiar no resultado.' }));

  const agora = new Date();
  const hoje = iso(agora);
  const ontem = iso(new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - 1));
  const EXEMPLO = { produto: 'dipirona', quantidade: 3, preco_unitario: 12.5, total: 37.5, loja: 'Drogaria Central', data: ontem };
  const DEFEITO = { produto: 'dipirona', quantidade: 3, preco_unitario: 12.5, total: 36, data: 'ontem', observacao: 'compra feita ontem' };

  const { caixa: caixaFrase, campo: frase } = campo('Frase', 'textarea', { text: FRASE, maxlength: '600', rows: '2' });

  const esquema = el('div', { class: 'extrator-rolagem' }, el('table', { class: 'extrator-esquema' },
    el('caption', { text: 'O esquema: o que a página espera receber' }),
    el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Campo' }), el('th', { scope: 'col', text: 'Tipo' }), el('th', { scope: 'col', text: 'O que é' }))),
    el('tbody', null, CAMPOS.map(c => el('tr', null, el('td', null, el('code', { text: c.nome })), el('td', { text: c.tipo }), el('td', { text: c.desc }))))));

  const promptVisto = el('pre');
  const detalhes = el('details', { class: 'vivo-detalhes' }, el('summary', { text: 'Ver o prompt enviado ao Claude' }), promptVisto);

  const quadro = quadroDeSaida('', { prosa: false });
  const corpo = el('ul', { class: 'extrator-lista' });
  const parecer = el('p', { class: 'extrator-parecer' });
  const conferencia = el('div', { class: 'extrator-conferencia', 'aria-live': 'polite' },
    el('p', { class: 'vivo-rotulo', text: 'Conferência feita pela página' }), corpo, parecer);

  const extrair = botao('Extrair com o Claude', null);
  extrair.hidden = true;
  const testar = botao('Ver uma saída com defeito', null, 'contorno');
  const nota = el('p', { class: 'lab-nota' });

  let estado = 'exemplo'; // exemplo | defeito | vivo

  function mostrar(valor, rotulo) {
    quadro.rotulo.textContent = rotulo;
    quadro.saida.classList.remove('erro');
    quadro.saida.textContent = JSON.stringify(valor, null, 2);
    const { linhas, problemas } = conferir(valor);
    corpo.replaceChildren(...linhas.map(l => el('li', { class: l.bom ? 'extrator-bom' : 'extrator-ruim' },
      el('span', { class: 'extrator-marca', text: l.bom ? 'ok' : 'atenção' }),
      el('span', { class: 'extrator-campo' }, el('code', { text: l.campo }), ' ', el('code', { text: l.recebido })),
      l.bom ? null : el('span', { class: 'extrator-linha', text: l.parecer }))));
    parecer.textContent = problemas === 0
      ? 'Tudo confere. Esta saída pode seguir para o resto do programa.'
      : `${problemas === 1 ? '1 problema' : problemas + ' problemas'}. Um programa bem feito recusa esta saída e pede de novo, em vez de seguir com dado errado.`;
    conferencia.hidden = false;
  }

  const rotuloDoExemplo = () => (frase.value.trim() === FRASE ? 'Exemplo de resposta' : 'Exemplo de resposta para a frase original');
  function verExemplo() {
    estado = 'exemplo';
    testar.textContent = 'Ver uma saída com defeito';
    mostrar(EXEMPLO, rotuloDoExemplo());
  }

  testar.addEventListener('click', () => {
    if (estado === 'defeito') { verExemplo(); return; }
    estado = 'defeito';
    testar.textContent = 'Voltar ao exemplo';
    mostrar(DEFEITO, 'Saída com defeito, para testar o conferidor');
  });

  const atualizarPrompt = () => { promptVisto.textContent = montarPrompt(frase.value.trim() || '(frase vazia)', hoje); };
  frase.addEventListener('input', () => {
    atualizarPrompt();
    if (estado === 'exemplo') quadro.rotulo.textContent = rotuloDoExemplo();
  });

  secao.append(caixaFrase, esquema, detalhes, el('div', { class: 'acoes' }, extrair, testar), quadro.caixa, conferencia,
    el('p', { class: 'lab-nota', text: 'Repare em "ontem": o modelo só acerta a data porque o prompt informa que dia é hoje.' }), nota);
  atualizarPrompt();
  verExemplo();

  ligarClaude(secao, {
    botao: extrair,
    saida: quadro.saida,
    json: true,
    espera: 'Extraindo…',
    preparar: () => {
      const texto = frase.value.trim();
      if (!texto) { frase.focus(); return null; }
      return { entrada: montarPrompt(texto, hoje), opcoes: { modelTier: 'quick' } };
    },
    aoComecar: () => {
      estado = 'vivo';
      testar.textContent = 'Ver uma saída com defeito';
      quadro.aoVivo();
      conferencia.hidden = true;
      parecer.textContent = '';
    },
    aoTerminar: valor => mostrar(valor, 'Resposta do Claude'),
    aoFalhar: e => {
      if (!quadro.aposErro(e)) { verExemplo(); return; }
      if (e?.code === 'invalid_json') {
        corpo.replaceChildren();
        parecer.textContent = 'Sem JSON válido não há o que conferir. Todo programa que pede JSON a um modelo precisa tratar este caso.';
        conferencia.hidden = false;
      }
    },
    semClaude: e => { verExemplo(); nota.textContent = avisoSemClaude(e); },
  });
}
