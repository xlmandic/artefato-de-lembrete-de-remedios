// Laboratório: texto partido em tokens. Simulação didática, não é o tokenizador de um modelo real.

import { el, hash, fmtNum, fmtDec } from '../util.js';
import { cabecalho, campo } from './util.js';

// Palavras muito frequentes: viram um token só.
const COMUNS = new Set(`a o as os um uma uns umas de do da dos das em no na nos nas ao aos à às por para pelo pela pelos pelas com sem sob sobre entre até desde
e ou mas que se como quando onde porque pois também já ainda só muito muita muitos mais menos bem mal sim não nem
eu tu você vocês ele ela nós eles elas me te lhe meu minha meus seu sua seus nosso nossa este esta esse essa isso isto aquele aquela aquilo
qual quais quem cada todo toda todos todas outro outra outros mesmo mesma algum alguma nenhum nada tudo
ser é são era foi foram estar está estão estava ter tem têm tinha haver há fazer faz fez feito pode podem poder vai vão ir vem ver dar deu
dizer disse saber sabe querer quer usar usa fica ficar tomar tomo toma tomou
hoje ontem amanhã agora depois antes sempre nunca aqui ali lá então assim
dia dias noite ano anos mês vez vezes tempo hora horas casa vida mundo coisa coisas parte lado forma caso tipo nome
pessoa pessoas gente homem mulher filho filha pai mãe água texto palavra frase conta total pedido cliente
novo nova bom boa grande pequeno primeiro primeira último última dois três quatro cinco seis sete oito nove dez cem mil
real reais preço loja almoço café trabalho curso aula modelo dados resposta pergunta exemplo
the of and to in is it you that for on with as are this be at or from by not have an can will`.split(/\s+/));

const SUFIXOS = ['mente', 'ções', 'ção', 'idade', 'ável', 'ível', 'ismo', 'ista', 'mento', 'ador', 'adora', 'ando', 'endo', 'indo', 'eiro', 'eira', 'inho', 'inha', 'ários', 'ário', 'ais', 'ing', 'tion'];
const VOGAL = /[aeiouáàâãéêíóôõúü]/i;

/** Parte um trecho em pedaços de 2 a 5 letras, cortando antes de uma consoante seguida de vogal. */
function fatiar(s) {
  if (s.length <= 5) return [s];
  const partes = [];
  let ini = 0;
  while (s.length - ini > 5) {
    let corte = -1;
    for (let k = ini + 4; k >= ini + 2; k--) {
      if (!VOGAL.test(s[k]) && VOGAL.test(s[k + 1] || '')) { corte = k; break; }
    }
    if (corte < 0) corte = ini + 4;
    partes.push(s.slice(ini, corte));
    ini = corte;
  }
  partes.push(s.slice(ini));
  if (partes.length > 1 && partes[partes.length - 1].length === 1) partes[partes.length - 2] += partes.pop();
  return partes;
}

function quebrarPalavra(p) {
  const baixa = p.toLowerCase();
  if (COMUNS.has(baixa) || p.length <= 4) return [p];
  for (const s of SUFIXOS) {
    if (baixa.endsWith(s) && p.length - s.length >= 3) return [...fatiar(p.slice(0, -s.length)), p.slice(-s.length)];
  }
  return fatiar(p);
}

/** Devolve a lista de tokens (textos) e o número de palavras. */
export function tokenizar(texto) {
  const tokens = [];
  let palavras = 0;
  let espaco = '';
  const re = /(\s+)|([0-9]+)|([A-Za-zÀ-ÖØ-öø-ÿ]+)|(.)/gsu;
  let m;
  while ((m = re.exec(texto))) {
    if (m[1] !== undefined) {
      const brancos = [...m[1]];
      // o último espaço simples gruda no que vier depois; o resto vira token próprio
      if (espaco) { tokens.push(espaco); espaco = ''; }
      brancos.forEach((c, i) => {
        if (c === ' ' && i === brancos.length - 1) espaco = ' ';
        else tokens.push(c);
      });
    } else if (m[2] !== undefined) {
      palavras++;
      const partes = m[2].match(/\d{1,3}/g);
      partes[0] = espaco + partes[0];
      espaco = '';
      tokens.push(...partes);
    } else if (m[3] !== undefined) {
      palavras++;
      const partes = quebrarPalavra(m[3]);
      partes[0] = espaco + partes[0];
      espaco = '';
      tokens.push(...partes);
    } else {
      tokens.push(espaco + m[4]);
      espaco = '';
    }
  }
  if (espaco) tokens.push(espaco);
  return { tokens, palavras };
}

const visivel = t => t.replace(/\n/g, '\\n').replace(/\t/g, '\\t').replace(/^ +$/, s => '·'.repeat(s.length));

const EXEMPLOS = [
  ['Frase do dia a dia', 'O paciente tomou o remédio depois do almoço e voltou para o trabalho.'],
  ['Palavras raras', 'O otorrinolaringologista achou a situação inconstitucionalíssima.'],
  ['Números e preço', 'Pedido 20261221: total de R$ 1.249,90 em 12 parcelas.'],
  ['Em inglês', 'The patient took the medicine after lunch and went back to work.'],
];
const LIMITE = 400;

export function montar(secao) {
  cabecalho(secao, 'Tokenizador', 'Simulação');
  secao.append(el('p', { text: 'Digite ou escolha um exemplo. Cada caixa é um token, com o número que o modelo enxerga no lugar do texto.' }));

  const c = campo('Seu texto', 'textarea', { rows: '3', maxlength: '3000' });
  c.campo.value = 'Você já usa IA todo dia. Agora vai ver como um paralelepípedo de 2026 vira tokens.';
  const fichas = el('div', { class: 'lab-fichas tokenizador-fichas', role: 'img' });
  const sobra = el('p', { class: 'lab-nota' });
  const dd = { car: el('dd'), pal: el('dd'), tok: el('dd'), razao: el('dd') };

  function atualizar() {
    const texto = c.campo.value;
    const { tokens, palavras } = tokenizar(texto);
    fichas.replaceChildren(...tokens.slice(0, LIMITE).map((t, i) =>
      el('span', { class: 'lab-ficha' + (i % 2 ? ' alt' : '') }, visivel(t), el('small', { text: String(256 + hash(t) % 49000) }))));
    fichas.setAttribute('aria-label', tokens.length
      ? `O texto virou ${tokens.length} tokens: ${tokens.slice(0, 60).map(t => visivel(t).trim() || 'espaço').join(' | ')}${tokens.length > 60 ? ' e mais.' : ''}`
      : 'Nenhum token: o campo está vazio.');
    sobra.textContent = tokens.length > LIMITE ? `Mostrando os primeiros ${LIMITE} de ${fmtNum(tokens.length)} tokens. A contagem vale para o texto inteiro.` : '';
    sobra.hidden = tokens.length <= LIMITE;
    dd.car.textContent = fmtNum([...texto].length);
    dd.pal.textContent = fmtNum(palavras);
    dd.tok.textContent = fmtNum(tokens.length);
    dd.razao.textContent = palavras ? fmtDec(tokens.length / palavras, 2) : '0';
  }

  c.campo.addEventListener('input', atualizar);
  const atalhos = el('div', { class: 'lab-chips tokenizador-atalhos' }, EXEMPLOS.map(([rotulo, texto]) =>
    el('button', { type: 'button', class: 'lab-chip', text: rotulo, onclick: () => { c.campo.value = texto; atualizar(); } })));

  secao.append(
    c.caixa, atalhos, fichas, sobra,
    el('dl', { class: 'lab-num' },
      el('div', null, el('dt', { text: 'Caracteres' }), dd.car),
      el('div', null, el('dt', { text: 'Palavras' }), dd.pal),
      el('div', null, el('dt', { text: 'Tokens' }), dd.tok),
      el('div', null, el('dt', { text: 'Tokens por palavra' }), dd.razao)),
    el('p', { class: 'lab-nota', text: 'O que foi simplificado: um tokenizador de verdade aprende os pedaços em bilhões de textos, e cada modelo tem o seu. Aqui os cortes seguem regras simples e os números são inventados. Para a contagem exata de um texto, use o contador de tokens do fornecedor do modelo.' }));
  atualizar();
}
