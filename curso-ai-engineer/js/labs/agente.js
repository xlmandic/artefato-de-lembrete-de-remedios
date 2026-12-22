// Laboratório: agente com ferramentas. O Claude recebe a pergunta e três funções desta página
// e decide sozinho quais pedir, em que ordem. A página executa cada pedido e mostra o rastro.

import { el, semAcento, fmtDec } from '../util.js';
import { cabecalho, campo, botao, ligarClaude, quadroDeSaida, avisoSemClaude } from './util.js';

// ---- A loja: o Claude não vê esta tabela, só o que as ferramentas devolvem ----
const TABELA = [
  { produto: 'arroz 5 kg', preco: 27.9, estoque: 14 },
  { produto: 'feijão carioca 1 kg', preco: 8.49, estoque: 30 },
  { produto: 'café torrado 500 g', preco: 18.9, estoque: 0 },
  { produto: 'leite integral 1 L', preco: 5.39, estoque: 48 },
  { produto: 'açúcar refinado 1 kg', preco: 4.99, estoque: 22 },
  { produto: 'óleo de soja 900 ml', preco: 7.29, estoque: 9 },
  { produto: 'macarrão espaguete 500 g', preco: 4.59, estoque: 17 },
  { produto: 'sabão em pó 1 kg', preco: 12.9, estoque: 5 },
];

const SOBRAS = new Set('de da do em kg g ml l pacote pacotes caixa caixas saco sacos lata latas um uma o a os as para com litro litros quilo quilos unidade unidades tipo'.split(' '));
const palavrasDe = texto => semAcento(String(texto ?? '')).split(/[^a-z0-9]+/)
  .filter(p => p.length >= 2 && !SOBRAS.has(p) && !/^\d+$/.test(p))
  .map(p => (p.length > 3 && p.endsWith('s') ? p.slice(0, -1) : p));

for (const item of TABELA) item.chave = palavrasDe(item.produto);
const NOMES = TABELA.map(i => i.produto).join('; ');
const combina = (pedida, chave) => pedida === chave || (pedida.length >= 3 && chave.startsWith(pedida)) || (chave.length >= 4 && pedida.startsWith(chave));

/** Acha um produto pelo nome, tolerando variações. Erros voltam ao modelo como texto, para ele tentar de novo. */
function achar(nome) {
  const pedidas = palavrasDe(nome);
  if (!pedidas.length) throw new Error(`Informe o nome do produto. Produtos da loja: ${NOMES}.`);
  const pontos = TABELA.map(item => pedidas.filter(p => item.chave.some(c => combina(p, c))).length);
  const melhor = Math.max(...pontos);
  if (!melhor) throw new Error(`Produto não encontrado: "${nome}". Produtos da loja: ${NOMES}.`);
  const candidatos = TABELA.filter((_, i) => pontos[i] === melhor);
  if (candidatos.length > 1) throw new Error(`Mais de um produto combina com "${nome}": ${candidatos.map(c => c.produto).join('; ')}. Repita com o nome completo.`);
  return candidatos[0];
}

/** Calculadora segura: só números, + - * / e parênteses. Nada de eval. */
export function calcular(expressao) {
  const s = String(expressao ?? '').replace(/\s+/g, '').replace(/,/g, '.').replace(/[x×]/gi, '*').replace(/÷/g, '/');
  if (!s || s.length > 200 || !/^[0-9+\-*/().]+$/.test(s)) throw new Error('Expressão inválida. Use apenas números e os sinais + - * / e parênteses.');
  let i = 0;
  const numero = () => {
    const m = /^(\d+(\.\d+)?|\.\d+)/.exec(s.slice(i));
    if (!m) throw new Error('Expressão inválida perto de "' + s.slice(i, i + 8) + '".');
    i += m[0].length;
    return parseFloat(m[0]);
  };
  const fator = () => {
    if (s[i] === '(') { i++; const v = soma(); if (s[i] !== ')') throw new Error('Falta fechar um parêntese.'); i++; return v; }
    if (s[i] === '-') { i++; return -fator(); }
    if (s[i] === '+') { i++; return fator(); }
    return numero();
  };
  const produto = () => {
    let v = fator();
    while (s[i] === '*' || s[i] === '/') {
      const op = s[i++];
      const d = fator();
      if (op === '/' && d === 0) throw new Error('Divisão por zero.');
      v = op === '*' ? v * d : v / d;
    }
    return v;
  };
  const soma = () => {
    let v = produto();
    while (s[i] === '+' || s[i] === '-') { const op = s[i++]; const d = produto(); v = op === '+' ? v + d : v - d; }
    return v;
  };
  const v = soma();
  if (i !== s.length) throw new Error('Expressão inválida perto de "' + s.slice(i, i + 8) + '".');
  return Math.round(v * 10000) / 10000;
}

// O que cada ferramenta faz de verdade, aqui na página.
const FUNCOES = {
  consultar_preco: ({ produto }) => { const i = achar(produto); return { produto: i.produto, preco: i.preco }; },
  consultar_estoque: ({ produto }) => { const i = achar(produto); return { produto: i.produto, estoque: i.estoque }; },
  calcular: ({ expressao }) => ({ resultado: calcular(expressao) }),
};

// O que o Claude recebe sobre cada ferramenta: nome, descrição e formato da entrada. O código ele nunca vê.
const DESCRICOES = [
  {
    name: 'consultar_preco',
    description: 'Consulta o preço atual de um produto da loja. Devolve o nome exato do produto e o preço em reais. Use sempre que precisar de um preço.',
    inputSchema: { type: 'object', properties: { produto: { type: 'string', description: 'Nome do produto, por exemplo "arroz"' } }, required: ['produto'] },
  },
  {
    name: 'consultar_estoque',
    description: 'Consulta quantas unidades de um produto há em estoque. Devolve o nome exato do produto e o número de unidades. Estoque 0 significa produto em falta.',
    inputSchema: { type: 'object', properties: { produto: { type: 'string', description: 'Nome do produto, por exemplo "café"' } }, required: ['produto'] },
  },
  {
    name: 'calcular',
    description: 'Calcula uma expressão aritmética com números, os sinais + - * / e parênteses, por exemplo "3 * 27.90 + 2 * 8.49". Devolve o resultado. Use para toda conta, em vez de calcular de cabeça.',
    inputSchema: { type: 'object', properties: { expressao: { type: 'string', description: 'A expressão, com ponto como separador decimal' } }, required: ['expressao'] },
  },
];

const ATALHOS = [
  'Quanto custam 3 pacotes de arroz e 2 de feijão?',
  'Tem café? Se não tiver, quanto está o leite?',
  'Com R$ 50, quantos pacotes de sabão em pó eu levo e quanto sobra?',
];

const GRAVADO = {
  pergunta: ATALHOS[0],
  chamadas: [
    ['consultar_preco', { produto: 'arroz' }],
    ['consultar_preco', { produto: 'feijão' }],
    ['calcular', { expressao: '3 * 27.90 + 2 * 8.49' }],
  ],
  resposta: 'Três pacotes de arroz de 5 kg (R$ 27,90 cada) e dois de feijão carioca de 1 kg (R$ 8,49 cada) saem por R$ 100,68.',
  narracao: [
    'A pergunta chega ao Claude junto com a descrição das três ferramentas. Ele ainda não sabe nenhum preço.',
    'Para saber o preço do arroz, o Claude não responde ao cliente: ele pede que a página execute consultar_preco. A página executa e devolve o resultado.',
    'Com o primeiro resultado em mãos, ele pede o segundo preço.',
    'Agora ele tem os dois preços e pede a conta à ferramenta calcular, em vez de fazer de cabeça.',
    'Com tudo o que precisa, o Claude para de pedir ferramentas e escreve a resposta. O ciclo terminou.',
  ],
};

const instrucao = pergunta => `Você é o assistente de um mercadinho de bairro e atende um cliente.
- Você não conhece preços nem estoque: consulte as ferramentas antes de afirmar qualquer valor.
- Faça toda conta com a ferramenta calcular.
- Se um produto não existir na loja ou estiver em falta, diga isso com clareza.
- Responda em português do Brasil, em até 80 palavras, em texto simples, mostrando os valores que usou.

Pergunta do cliente: ${pergunta}`;

export function montar(secao) {
  cabecalho(secao, 'Agente com ferramentas', 'Ao vivo com o Claude');
  secao.append(el('p', { text: 'O Claude recebe a pergunta e três ferramentas. Ele não vê a tabela da loja: só chega aos preços e ao estoque pedindo que a página execute uma ferramenta. O rastro mostra cada pedido.' }));

  const tabela = el('details', { class: 'vivo-detalhes', open: true },
    el('summary', { text: 'A tabela da loja (o Claude não a vê)' }),
    el('div', { class: 'agente-rolagem' }, el('table', { class: 'agente-tabela' },
      el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Produto' }), el('th', { scope: 'col', text: 'Preço' }), el('th', { scope: 'col', text: 'Estoque' }))),
      el('tbody', null, TABELA.map(i => el('tr', null,
        el('td', { text: i.produto }), el('td', { class: 'agente-num', text: 'R$ ' + fmtDec(i.preco, 2) }),
        el('td', { class: 'agente-num', text: i.estoque === 0 ? '0 (em falta)' : String(i.estoque) })))))));

  const descricoes = el('details', { class: 'vivo-detalhes' },
    el('summary', { text: 'O que o Claude recebe sobre as ferramentas' }),
    el('pre', { text: JSON.stringify(DESCRICOES, null, 2) }));

  const { caixa: caixaPergunta, campo: pergunta } = campo('Pergunta do cliente', 'text', { value: ATALHOS[0], maxlength: '200', autocomplete: 'off' });
  const atalhos = el('div', { class: 'lab-chips vivo-chips', role: 'group', 'aria-label': 'Perguntas prontas' },
    ATALHOS.map(a => el('button', { type: 'button', class: 'lab-chip', text: a, onclick: () => { pergunta.value = a; pergunta.focus(); } })));

  const perguntar = botao('Perguntar ao agente', null);
  perguntar.hidden = true;
  pergunta.addEventListener('keydown', e => { if (e.key === 'Enter' && !perguntar.hidden && !perguntar.disabled) perguntar.click(); });
  const repassar = botao('Repassar passo a passo', null, 'contorno');

  const rotuloRastro = el('p', { class: 'vivo-rotulo', text: 'Exemplo de execução' });
  const narracao = el('p', { class: 'agente-narracao', 'aria-live': 'polite' });
  const rastro = el('ol', { class: 'lab-etapas agente-rastro', 'aria-live': 'polite' });
  const quadro = quadroDeSaida('', { rotuloVivo: 'Resposta final' });
  const nota = el('p', { class: 'lab-nota' });

  let usadas = 0;
  let semFerramentas = false;

  const passoPergunta = texto => rastro.append(el('li', null, el('span', { class: 'quem', text: 'O cliente pergunta' }), el('p', { text: texto })));

  function novoPasso(nome, entrada) {
    const res = el('pre', { text: 'executando…' });
    rastro.append(el('li', null,
      el('span', { class: 'quem' }, 'O Claude pediu a ferramenta ', el('code', { text: nome })),
      el('pre', { text: 'entrada:   ' + JSON.stringify(entrada) }),
      res));
    return {
      resultado(texto, falhou) {
        res.textContent = (falhou ? 'erro:      ' : 'resultado: ') + texto;
        if (falhou) res.classList.add('agente-erro');
      },
    };
  }

  /** Executa a função da página e registra o pedido e o resultado no rastro. */
  function executar(nome, entrada) {
    const passo = novoPasso(nome, entrada);
    usadas++;
    try {
      const r = FUNCOES[nome](entrada);
      passo.resultado(JSON.stringify(r));
      return r;
    } catch (e) {
      passo.resultado(e.message, true);
      throw e; // o Claude recebe "Error: mensagem" e segue em frente
    }
  }

  // ---- Execução gravada ----
  const TOTAL = GRAVADO.chamadas.length + 2;
  let passoAtual = 0; // 0: não está repassando

  function mostrarGravado(ate = TOTAL) {
    rastro.replaceChildren();
    passoPergunta(GRAVADO.pergunta);
    for (const [nome, entrada] of GRAVADO.chamadas.slice(0, Math.max(0, ate - 1))) {
      try { executar(nome, entrada); } catch { /* o erro já está no rastro */ }
    }
    const completo = ate >= TOTAL;
    quadro.caixa.hidden = !completo;
    if (completo) quadro.exemplo(GRAVADO.resposta, 'Exemplo de resposta');
  }

  function fimDoRepasse() {
    passoAtual = 0;
    repassar.textContent = 'Repassar passo a passo';
  }

  repassar.addEventListener('click', () => {
    passoAtual++;
    mostrarGravado(passoAtual);
    narracao.textContent = GRAVADO.narracao[passoAtual - 1] || '';
    if (passoAtual >= TOTAL) {
      rotuloRastro.textContent = 'Exemplo de execução';
      fimDoRepasse();
    } else {
      rotuloRastro.textContent = `Exemplo de execução, passo ${passoAtual} de ${TOTAL}`;
      repassar.textContent = 'Próximo passo';
    }
  });

  function verExemplo() {
    fimDoRepasse();
    rotuloRastro.textContent = 'Exemplo de execução';
    narracao.textContent = '';
    mostrarGravado();
  }

  const travar = sim => {
    pergunta.disabled = sim;
    repassar.disabled = sim;
    for (const b of atalhos.querySelectorAll('button')) b.disabled = sim;
  };

  secao.append(tabela, descricoes, caixaPergunta, atalhos,
    el('div', { class: 'acoes' }, perguntar, repassar),
    rotuloRastro, narracao, rastro, quadro.caixa,
    el('p', { class: 'lab-nota', text: 'Ao vivo, pode levar até um minuto: a cada ferramenta usada, o Claude lê o resultado e pensa de novo. Confira os números da resposta com a tabela.' }),
    nota);

  verExemplo();

  ligarClaude(secao, {
    botao: perguntar,
    saida: quadro.saida,
    espera: 'Pensando… Pode levar até um minuto.',
    requisito: async sample => {
      const limites = await sample.limits();
      semFerramentas = !limites?.tools;
      return !semFerramentas;
    },
    preparar: () => {
      const texto = pergunta.value.trim();
      if (!texto) { pergunta.focus(); return null; }
      const tools = DESCRICOES.map(d => ({
        ...d,
        execute: input => executar(d.name, input && typeof input === 'object' ? input : {}),
      }));
      return { entrada: instrucao(texto), opcoes: { tools } }; // chamadas com ferramentas não usam cache
    },
    aoComecar: () => {
      fimDoRepasse();
      travar(true);
      usadas = 0;
      rastro.replaceChildren();
      passoPergunta(pergunta.value.trim());
      rotuloRastro.textContent = 'Execução ao vivo';
      narracao.textContent = '';
      quadro.caixa.hidden = false;
      quadro.aoVivo();
    },
    aoTerminar: r => {
      travar(false);
      if (r?.truncated) quadro.saida.textContent += '\n\n(A resposta foi cortada.)';
      narracao.textContent = usadas === 0
        ? 'O Claude respondeu sem usar ferramentas. Confira se os números batem com a tabela.'
        : `O Claude usou ${usadas === 1 ? '1 ferramenta' : usadas + ' ferramentas'} antes de responder.`;
    },
    aoFalhar: e => {
      travar(false);
      if (e?.code === 'tools_unavailable') {
        // O Claude existe aqui, mas esta visita não deixa usar ferramentas: volta para a execução gravada.
        semFerramentas = true;
        perguntar.hidden = true;
        avisarSemClaude();
        return;
      }
      if (quadro.aposErro(e, 'Resposta final')) return;
      if (usadas > 0) {
        quadro.rotulo.textContent = 'Resposta final';
        quadro.saida.textContent = 'A execução parou antes da resposta. As ferramentas acima já tinham sido executadas.';
      } else {
        verExemplo();
      }
    },
    semClaude: e => { travar(false); avisarSemClaude(e); },
  });

  function avisarSemClaude(erro) {
    verExemplo();
    nota.textContent = (semFerramentas
      ? 'Nesta página o Claude não pode usar ferramentas. Fica o exemplo de execução.'
      : avisoSemClaude(erro)) + ' Use "Repassar passo a passo" para acompanhar o ciclo.';
  }
}
