// Laboratório: RAG em miniatura. Pergunta -> busca nos trechos -> prompt montado -> resposta.
// A busca é uma imitação simples da busca por significado, feita aqui na página:
// compara radicais de palavras e um pequeno mapa de ideias (sinônimos). Um sistema real usa embeddings.

import { el, semAcento, fmtDec } from '../util.js';
import { cabecalho, campo, botao, ligarClaude, quadroDeSaida, avisoSemClaude } from './util.js';

const BASE = [
  { n: 1, titulo: 'Horário', texto: 'O Empório Jatobá abre de segunda a sábado, das 7h às 20h, e aos domingos e feriados, das 8h às 13h.' },
  { n: 2, titulo: 'Entrega', ideias: ['preco'], texto: 'Entregamos no bairro e nos bairros vizinhos em até 2 horas. A taxa é de R$ 6,00, e a entrega sai grátis em compras acima de R$ 120,00.' },
  { n: 3, titulo: 'Troca e devolução', texto: 'Produto com defeito ou vencido é trocado em até 7 dias, com o cupom fiscal. Frutas, legumes e verduras só são trocados no mesmo dia da compra.' },
  { n: 4, titulo: 'Formas de pagamento', texto: 'Aceitamos Pix, dinheiro, cartão de débito e cartão de crédito. No crédito, parcelamos em até 3 vezes sem juros em compras acima de R$ 150,00. Não aceitamos cheque.' },
  { n: 5, titulo: 'Preços da semana: mercearia', texto: 'Arroz tipo 1, pacote de 5 kg: R$ 27,90. Feijão carioca, 1 kg: R$ 8,49. Açúcar refinado, 1 kg: R$ 4,99. Óleo de soja, 900 ml: R$ 7,29.' },
  { n: 6, titulo: 'Preços da semana: café da manhã', texto: 'Café torrado e moído, 500 g: R$ 18,90. Leite integral, 1 litro: R$ 5,39. Pão francês: R$ 17,90 o quilo. Queijo minas frescal: R$ 39,90 o quilo.' },
  { n: 7, titulo: 'Promoção de quarta', texto: 'Toda quarta-feira é dia de feira no Empório: frutas, legumes e verduras com 20% de desconto. A promoção não vale para entregas.' },
  { n: 8, titulo: 'Cadastro e pontos', texto: 'O cadastro no programa Cliente Jatobá é gratuito e pede nome, CPF e celular. Cada R$ 1,00 em compras vale 1 ponto, e 500 pontos viram R$ 10,00 de desconto.' },
  { n: 9, titulo: 'Encomendas', texto: 'Cestas de café da manhã e kits para festa devem ser encomendados com 2 dias de antecedência, pelo WhatsApp ou no balcão, com pagamento de metade do valor no pedido.' },
  { n: 10, titulo: 'Estacionamento e atendimento', texto: 'A loja tem 6 vagas gratuitas para clientes, por até 30 minutos. O atendimento pelo WhatsApp funciona no mesmo horário da loja.' },
];

const ATALHOS = [
  { pergunta: 'Vocês entregam em casa? Quanto custa?', resposta: 'Sim. Entregamos no bairro e nos bairros vizinhos em até 2 horas. A taxa é de R$ 6,00, e a entrega sai grátis em compras acima de R$ 120,00 [2].' },
  { pergunta: 'Posso pagar com cartão em 3 vezes?', resposta: 'Pode, no cartão de crédito: parcelamos em até 3 vezes sem juros quando a compra passa de R$ 150,00 [4].' },
  { pergunta: 'Quanto está o café?', resposta: 'O café torrado e moído de 500 g está R$ 18,90 nesta semana [6].' },
  { pergunta: 'Que dia tem desconto nas frutas?', resposta: 'Na quarta-feira. Frutas, legumes e verduras ficam com 20% de desconto, mas a promoção não vale para entregas [7].' },
  { pergunta: 'Vocês vendem ração para cachorro?', resposta: 'Não encontrei essa informação nos documentos da loja. Vale perguntar direto no balcão ou pelo WhatsApp do Empório.' },
];

// ---- Busca simulada ----
const PARADAS = new Set('a o as os um uma uns umas de da do das dos e ou em no na nos nas por para pra com sem que se ao aos eu voce voces me meu minha tem ter ha sao ser esta estao isso este essa esse como qual quais onde mais ja nao sim so la aqui ate cada sobre entre posso pode'.split(' '));

// Palavras diferentes que apontam para a mesma ideia. É o que imita, de longe, a busca por significado.
const IDEIAS = [
  { id: 'entrega', radicais: ['entreg', 'frete', 'delivery', 'levam', 'domicil', 'motoboy', 'taxa', 'casa'] },
  { id: 'pagamento', radicais: ['pag', 'cart', 'credit', 'debit', 'pix', 'dinheir', 'parcel', 'vezes', 'juro', 'cheque', 'boleto'] },
  { id: 'horario', radicais: ['horari', 'abre', 'abert', 'abrem', 'fecha', 'domingo', 'sabado', 'feriado'] },
  { id: 'troca', radicais: ['troc', 'devol', 'defeit', 'vencid', 'estrag', 'reembols', 'cupom'] },
  { id: 'preco', radicais: ['prec', 'quanto', 'custa', 'caro', 'barat'] },
  { id: 'promocao', radicais: ['promo', 'descont', 'oferta', 'liquid'] },
  { id: 'hortifruti', radicais: ['frut', 'legum', 'verdur', 'hortifrut', 'feira'] },
  { id: 'cadastro', radicais: ['cadastr', 'fidelidad', 'ponto', 'cpf', 'program'] },
  { id: 'encomenda', radicais: ['encomend', 'cesta', 'kit', 'festa', 'antecedenc', 'reserv'] },
  { id: 'estacionamento', radicais: ['estacion', 'vaga', 'carro', 'moto'] },
  { id: 'contato', radicais: ['whatsapp', 'zap', 'telefon', 'contato', 'atendiment'] },
];

const radical = p => {
  const r = p.length > 3 && p.endsWith('s') ? p.slice(0, -1) : p;
  return r.length > 5 ? r.slice(0, 5) : r;
};

/** Traços de um texto: radicais das palavras (peso 1) e ideias reconhecidas (peso 2). */
function tracos(texto, ideiasExtras = []) {
  const mapa = new Map();
  for (const p of semAcento(texto).split(/[^a-z0-9]+/)) {
    if (!p || PARADAS.has(p) || (p.length < 2 && !/\d/.test(p))) continue;
    mapa.set(radical(p), 1);
    for (const ideia of IDEIAS) if (ideia.radicais.some(r => p.startsWith(r))) mapa.set('#' + ideia.id, 2);
  }
  for (const id of ideiasExtras) mapa.set('#' + id, 2);
  return mapa;
}

for (const t of BASE) t.tracos = tracos(`${t.titulo} ${t.texto}`, t.ideias);

/** Os 3 trechos com a maior parte do sentido da pergunta. A nota vai de 0 a 1. */
export function buscar(pergunta) {
  const q = tracos(pergunta);
  const total = [...q.values()].reduce((a, b) => a + b, 0);
  return BASE.map(t => {
    let soma = 0;
    for (const [traco, peso] of q) if (t.tracos.has(traco)) soma += peso;
    return { ...t, nota: total ? soma / total : 0 };
  }).sort((a, b) => b.nota - a.nota || a.n - b.n).slice(0, 3);
}

const montarPrompt = (pergunta, achados) => `Você é o atendente virtual do Empório Jatobá. Responda à pergunta do cliente usando somente os trechos abaixo.
- Cite entre colchetes o número do trecho que sustenta cada informação, assim: [2].
- Se os trechos não trouxerem a resposta, diga que não encontrou essa informação e sugira falar com a loja. Não invente.
- Responda em português do Brasil, em até 80 palavras, em texto simples.

<trechos>
${achados.map(t => `[${t.n}] ${t.titulo}: ${t.texto}`).join('\n')}
</trechos>

<pergunta>
${pergunta}
</pergunta>`;

const NOTA_BAIXA = 0.2;

export function montar(secao) {
  cabecalho(secao, 'RAG em miniatura', 'Ao vivo com o Claude');
  secao.append(el('p', { text: 'A base é o manual de uma mercearia fictícia, o Empório Jatobá, dividido em 10 trechos. Faça uma pergunta e acompanhe as três etapas.' }));

  const { caixa: caixaPergunta, campo: pergunta } = campo('Pergunta do cliente', 'text', { value: ATALHOS[0].pergunta, maxlength: '200', autocomplete: 'off' });
  const atalhos = el('div', { class: 'lab-chips vivo-chips', role: 'group', 'aria-label': 'Perguntas prontas' },
    ATALHOS.map(a => el('button', { type: 'button', class: 'lab-chip', text: a.pergunta, onclick: () => { pergunta.value = a.pergunta; atualizar(); } })));

  const achadosEl = el('ol', { class: 'rag-achados' });
  const promptVisto = el('pre');
  const quadro = quadroDeSaida('');
  const responder = botao('Responder com o Claude', null);
  responder.hidden = true;
  const nota = el('p', { class: 'lab-nota' });

  let achados = [];
  let temClaude = null;     // null: ainda não se sabe
  let respondida = null;    // pergunta cuja resposta ao vivo está na tela

  function mostrarExemplo() {
    respondida = null;
    const texto = pergunta.value.trim();
    const pronto = ATALHOS.find(a => a.pergunta === texto);
    if (pronto) { quadro.exemplo(pronto.resposta, 'Exemplo de resposta'); return; }
    quadro.exemplo(
      !texto ? 'Escreva uma pergunta para ver a resposta.'
        : temClaude ? 'Toque em "Responder com o Claude" para ver a resposta a esta pergunta.'
        : temClaude === false ? 'As respostas de exemplo existem só para as perguntas prontas.' : '',
      'Resposta');
  }

  function atualizar() {
    const texto = pergunta.value.trim();
    achados = buscar(texto);
    achadosEl.replaceChildren(...achados.map(t => el('li', { class: 'rag-achado' + (t.nota < NOTA_BAIXA ? ' rag-fraco' : '') },
      el('div', { class: 'rag-cab' },
        el('span', { text: `[${t.n}] ${t.titulo}` }),
        el('span', { class: 'rag-nota', text: `nota ${fmtDec(t.nota, 2)}${t.nota < NOTA_BAIXA ? ', baixa' : ''}` })),
      el('div', { class: 'rag-barra', 'aria-hidden': 'true' }, el('i', { style: `width:${Math.round(t.nota * 100)}%` })),
      el('p', { text: t.texto }))));
    promptVisto.textContent = montarPrompt(texto || '(pergunta vazia)', achados);
    if (respondida !== texto) mostrarExemplo();
  }

  pergunta.addEventListener('input', atualizar);
  pergunta.addEventListener('keydown', e => { if (e.key === 'Enter' && !responder.hidden && !responder.disabled) responder.click(); });

  // Durante a chamada, a pergunta fica travada para a resposta na tela corresponder ao que foi perguntado.
  const travar = sim => {
    pergunta.disabled = sim;
    for (const b of atalhos.querySelectorAll('button')) b.disabled = sim;
  };

  secao.append(
    caixaPergunta, atalhos,
    el('h4', { class: 'rag-etapa', text: '1. Busca: os 3 trechos mais parecidos com a pergunta' }),
    achadosEl,
    el('h4', { class: 'rag-etapa', text: '2. Prompt: a pergunta e os trechos, juntos' }),
    el('details', { class: 'vivo-detalhes' }, el('summary', { text: 'Ver o prompt montado' }), promptVisto),
    el('h4', { class: 'rag-etapa', text: '3. Resposta: o modelo lê o prompt e responde' }),
    el('div', { class: 'acoes' }, responder),
    quadro.caixa,
    el('details', { class: 'vivo-detalhes' }, el('summary', { text: 'Ver a base inteira (10 trechos)' }),
      el('div', null, BASE.map(t => el('p', null, el('strong', { text: `[${t.n}] ${t.titulo}. ` }), t.texto)))),
    el('p', { class: 'lab-nota', text: 'A busca sempre devolve três trechos, mesmo quando nenhum serve. Quem impede a resposta inventada é a instrução do prompt. Teste com a pergunta da ração.' }),
    el('p', { class: 'lab-nota', text: 'A busca desta página é uma imitação: compara radicais de palavras e um pequeno mapa de sinônimos. Um sistema de verdade compara embeddings.' }),
    nota);

  atualizar();

  ligarClaude(secao, {
    botao: responder,
    saida: quadro.saida,
    preparar: () => {
      const texto = pergunta.value.trim();
      if (!texto) { pergunta.focus(); return null; }
      return { entrada: montarPrompt(texto, achados) };
    },
    aoComecar: () => { respondida = pergunta.value.trim(); quadro.aoVivo(); travar(true); },
    aoTerminar: r => { travar(false); if (r?.truncated) quadro.saida.textContent += '\n\n(A resposta foi cortada.)'; },
    aoFalhar: e => { travar(false); if (!quadro.aposErro(e)) mostrarExemplo(); },
    semClaude: e => { temClaude = false; mostrarExemplo(); nota.textContent = avisoSemClaude(e); },
  }).then(ok => {
    if (ok) { temClaude = true; if (respondida === null) mostrarExemplo(); }
  });
}
