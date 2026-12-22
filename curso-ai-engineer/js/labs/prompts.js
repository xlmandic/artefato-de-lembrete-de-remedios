// Laboratório: bancada de prompts. O mesmo trabalho pedido de dois jeitos, rodado ao vivo no Claude.

import { el } from '../util.js';
import { cabecalho, campo, botao, ligarClaude, quadroDeSaida, avisoSemClaude } from './util.js';

// A página embrulha o pedido para as duas respostas terem tamanho comparável.
const moldura = pedido => `Responda ao pedido abaixo como um assistente de chat responderia. Use no máximo 120 palavras, em texto simples, sem Markdown.

<pedido>
${pedido}
</pedido>`;

const LADOS = [
  {
    id: 'vago',
    titulo: 'Pedido vago',
    rodar: 'Rodar o pedido vago',
    linhas: '3',
    pedido: 'Escreve um aviso de aumento de preço.',
    exemplo: `Prezados clientes,

Informamos que, a partir de [data], os preços de nossos produtos serão reajustados em razão do aumento dos custos de [insumos]. O novo valor de [produto] será de R$ [valor].

Seguimos trabalhando para manter a qualidade que vocês já conhecem e agradecemos a compreensão.

Atenciosamente,
[Nome da empresa]

Se você me disser o produto, a data e o novo preço, eu ajusto o texto.`,
  },
  {
    id: 'bom',
    titulo: 'Pedido bem montado',
    rodar: 'Rodar o pedido bem montado',
    linhas: '11',
    pedido: `Escreva um aviso para os clientes de uma padaria de bairro sobre o reajuste do pão francês.

Contexto: o quilo passa de R$ 18,90 para R$ 20,90 a partir de 5 de janeiro. O motivo é a alta da farinha de trigo. É o primeiro reajuste em 14 meses.
Quem lê: clientes antigos, que passam na padaria todo dia e recebem o aviso pelo WhatsApp.
Tom: próximo e direto, sem pedir desculpas em excesso.
Formato: uma mensagem só, de até 60 palavras, sem emoji, terminando com um agradecimento.`,
    exemplo: 'Bom dia! A partir de 5 de janeiro, o quilo do pão francês passa de R$ 18,90 para R$ 20,90. A farinha de trigo subiu bastante, e este é o nosso primeiro reajuste em 14 meses. O pão continua saindo quentinho, do jeito de sempre. Obrigado por passar aqui todos os dias.',
  },
];

export function montar(secao) {
  cabecalho(secao, 'Bancada de prompts', 'Ao vivo com o Claude');
  secao.append(el('p', { text: 'O mesmo trabalho, pedido de dois jeitos. Rode cada um, compare o que volta e depois edite os pedidos para testar as suas ideias.' }));

  const nota = el('p', { class: 'lab-nota' });
  const pares = el('div', { class: 'prompts-pares' });
  const botoesDeRodar = [];

  for (const lado of LADOS) {
    const { caixa, campo: area } = campo(lado.titulo, 'textarea', { text: lado.pedido, maxlength: '2000', rows: lado.linhas });
    caixa.classList.add('prompts-lado');
    const quadro = quadroDeSaida(lado.exemplo);
    const rodar = botao(lado.rodar, null);
    rodar.hidden = true;
    botoesDeRodar.push(rodar);

    let mostraExemplo = true;
    const rotular = () => {
      if (mostraExemplo) quadro.rotulo.textContent = area.value.trim() === lado.pedido ? 'Exemplo de resposta' : 'Exemplo de resposta ao pedido original';
    };
    const voltarAoExemplo = () => { mostraExemplo = true; quadro.exemplo(); rotular(); };
    area.addEventListener('input', rotular);
    if (lado.id === 'bom') {
      // O pedido longo cresce com o texto, para ser lido inteiro sem rolar dentro do campo.
      const ajustar = () => {
        if (!area.scrollHeight) return;
        area.style.height = 'auto';
        area.style.height = `${area.scrollHeight + 2}px`;
      };
      area.addEventListener('input', ajustar);
      requestAnimationFrame(ajustar);
    }

    caixa.append(el('div', { class: 'acoes' }, rodar), quadro.caixa);
    pares.append(caixa);

    ligarClaude(secao, {
      botao: rodar,
      saida: quadro.saida,
      preparar: () => {
        const texto = area.value.trim();
        if (!texto) { area.focus(); return null; }
        return { entrada: moldura(texto), opcoes: { cache: false } }; // sem cache: rodar de novo pede outra resposta
      },
      aoComecar: () => { mostraExemplo = false; quadro.aoVivo(); },
      aoTerminar: r => { if (r?.truncated) quadro.saida.textContent += '\n\n(A resposta foi cortada.)'; },
      aoFalhar: e => { if (!quadro.aposErro(e)) voltarAoExemplo(); },
      semClaude: e => {
        voltarAoExemplo();
        nota.textContent = avisoSemClaude(e);
        if (e) for (const b of botoesDeRodar) b.hidden = true; // sem permissão, nenhum dos dois lados roda
      },
    });
  }

  secao.append(
    el('div', { class: 'prompts-caixa' }, pares),
    el('p', { class: 'prompts-observe-titulo', text: 'O que observar' }),
    el('ul', { class: 'prompts-observe' },
      el('li', { text: 'No pedido vago, o modelo precisa adivinhar o produto, a data, o tom e o tamanho. O que volta costuma ser um texto genérico, com lacunas ou com perguntas.' }),
      el('li', { text: 'No pedido bem montado, cada linha elimina uma adivinhação: o contexto, quem lê, o tom e o formato.' }),
      el('li', { text: 'Troque uma linha do segundo pedido, por exemplo quem lê, e rode de novo. Depois rode o mesmo pedido duas vezes: a resposta muda um pouco a cada vez.' })),
    el('p', { class: 'lab-nota', text: 'Para a comparação caber na tela, a página pede ao Claude respostas de até 120 palavras.' }),
    nota);
}
