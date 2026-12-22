// Laboratório: janela de contexto. Uma conversa roteirizada e uma janela pequena:
// o que não cabe sai da vista do modelo. Simulação.

import { el, fmtNum } from '../util.js';
import { cabecalho, campo, botao } from './util.js';

// [quem, texto, tokens] — os tokens são números fixos de exemplo
const CONVERSA = [
  ['voce', 'Oi! Meu nome é Rafael e eu tenho uma loja de material de construção em Campinas.', 22],
  ['modelo', 'Prazer, Rafael! Como posso ajudar a sua loja hoje?', 14],
  ['voce', 'Quero montar uma tabela de preços de cimento, areia e tijolo.', 16],
  ['modelo', 'Claro. Me passe os preços e eu organizo por produto e unidade.', 16],
  ['voce', 'Cimento a 42 reais o saco, areia a 150 o metro e tijolo a 1,20 a unidade.', 24],
  ['modelo', 'Pronto: cimento R$ 42,00 por saco, areia R$ 150,00 por metro cúbico, tijolo R$ 1,20 por unidade.', 30],
  ['voce', 'Agora escreva um aviso curto de promoção para o fim de semana.', 15],
  ['modelo', 'Promoção de fim de semana: cimento, areia e tijolo com preço especial. Venha conferir!', 22],
];
const PERGUNTA = ['voce', 'A propósito, qual é o meu nome?', 10];
const SABE = 'Seu nome é Rafael.';
const NAO_SABE = 'Não encontro o seu nome no trecho da conversa que eu consigo ver.';

export function montar(secao) {
  cabecalho(secao, 'Janela de contexto', 'Simulação');
  secao.append(el('p', { text: 'A cada mensagem, o aplicativo envia ao modelo a conversa inteira de novo. Quando ela passa do tamanho da janela, o começo deixa de ser enviado.' }));

  let limite = 120;
  let perguntou = false;
  const cL = campo('Tamanho da janela', 'range', { class: 'sim-controle', min: '60', max: '240', step: '10', value: String(limite) });
  const lista = el('ol', { class: 'janela-contexto-conversa' });
  const dd = { total: el('dd'), janela: el('dd'), visto: el('dd') };
  const leitura = el('p', { class: 'sim-leitura', 'aria-live': 'polite' });
  const acao = botao('Perguntar: qual é o meu nome?', () => { perguntou = !perguntou; desenhar(); });

  function desenhar() {
    const enviadas = perguntou ? [...CONVERSA, PERGUNTA] : CONVERSA;
    // De trás para a frente: entram as mensagens mais novas, enquanto couberem.
    let soma = 0, primeira = enviadas.length;
    for (let i = enviadas.length - 1; i >= 0; i--) {
      if (soma + enviadas[i][2] > limite) break;
      soma += enviadas[i][2];
      primeira = i;
    }
    const total = enviadas.reduce((s, m) => s + m[2], 0);
    const nomeVisivel = primeira === 0;

    const itens = [];
    enviadas.forEach(([quem, texto, tokens], i) => {
      if (i === primeira && primeira > 0) itens.push(el('li', { class: 'janela-contexto-corte', text: 'A janela começa aqui' }));
      const fora = i < primeira;
      itens.push(el('li', { class: `janela-contexto-msg ${quem}${fora ? ' fora' : ''}` },
        el('span', { class: 'janela-contexto-quem', text: quem === 'voce' ? 'Você' : 'Modelo' }),
        el('span', { class: 'janela-contexto-texto', text: texto }),
        el('span', { class: 'janela-contexto-pe', text: `${tokens} tokens${fora ? ', fora da vista do modelo' : ''}` })));
    });
    if (perguntou) {
      itens.push(el('li', { class: 'janela-contexto-msg modelo resposta' },
        el('span', { class: 'janela-contexto-quem', text: 'Modelo' }),
        el('span', { class: 'janela-contexto-texto', text: nomeVisivel ? SABE : NAO_SABE }),
        el('span', { class: 'janela-contexto-pe', text: 'resposta gerada só com o que estava na janela' })));
    }
    lista.replaceChildren(...itens);

    cL.caixa.firstChild.textContent = `Tamanho da janela: ${fmtNum(limite)} tokens`;
    cL.campo.setAttribute('aria-valuetext', `${limite} tokens`);
    dd.total.textContent = fmtNum(total);
    dd.janela.textContent = fmtNum(limite);
    dd.visto.textContent = fmtNum(soma);
    acao.textContent = perguntou ? 'Voltar para antes da pergunta' : 'Perguntar: qual é o meu nome?';
    leitura.textContent = !perguntou
      ? (primeira > 0
        ? `A conversa tem ${total} tokens e a janela comporta ${limite}. As ${primeira === 1 ? 'primeira mensagem ficou' : primeira + ' primeiras mensagens ficaram'} de fora. Faça a pergunta e veja o efeito.`
        : 'A conversa inteira cabe na janela. Diminua a janela ou faça a pergunta.')
      : (nomeVisivel
        ? 'A mensagem com o nome ainda está dentro da janela, então o modelo responde certo. Diminua a janela e veja a resposta mudar.'
        : 'A mensagem com o nome ficou fora da janela. O modelo não esqueceu: ele nunca recebeu essa parte. Aumente a janela e veja a resposta mudar.');
  }

  cL.campo.addEventListener('input', () => { limite = Number(cL.campo.value); desenhar(); });

  secao.append(
    cL.caixa,
    el('dl', { class: 'lab-num' },
      el('div', null, el('dt', { text: 'Tokens na conversa' }), dd.total),
      el('div', null, el('dt', { text: 'Cabem na janela' }), dd.janela),
      el('div', null, el('dt', { text: 'O modelo enxerga' }), dd.visto)),
    lista,
    el('div', { class: 'acoes' }, acao),
    leitura,
    el('p', { class: 'lab-nota', text: 'O que foi simplificado: a janela aqui é minúscula para caber na tela, e os tokens de cada mensagem são números de exemplo. As janelas de verdade vão de dezenas de milhares a um milhão de tokens, e cada aplicativo trata o excesso do seu jeito: corta o começo, resume o que passou ou avisa que a conversa ficou longa.' }));
  desenhar();
}
