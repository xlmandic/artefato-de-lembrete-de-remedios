// Laboratório: isso veio do modelo ou do aplicativo?

import { el } from '../util.js';
import { cabecalho } from './util.js';

const CASOS = [
  ['Resumiu em três linhas um texto que você colou.', 'modelo', 'Gerar texto a partir do que está na conversa é o trabalho do modelo.'],
  ['Lembrou o nome do seu cachorro, dito em uma conversa do mês passado.', 'app', 'Memória entre conversas é uma anotação que o aplicativo guarda e devolve ao modelo.'],
  ['Disse quanto está o dólar agora.', 'app', 'Informação de agora chega por uma ferramenta de busca oferecida pelo aplicativo.'],
  ['Traduziu um parágrafo para o inglês.', 'modelo', 'Tradução é texto que entra e texto que sai: trabalho do modelo.'],
  ['Avisou que você atingiu o limite de mensagens do plano.', 'app', 'Planos e limites são regras do produto. O modelo nem fica sabendo.'],
  ['Mostrou o site que você pediu funcionando em um painel ao lado.', 'app', 'O código foi escrito pelo modelo, mas o painel que executa e mostra é um recurso do aplicativo.'],
  ['Citou um livro que não existe, com autor e ano.', 'modelo', 'Inventar com confiança é um erro do próprio modelo. Você vai entender o motivo no módulo 3.'],
  ['Sabia que hoje é segunda-feira.', 'app', 'O modelo não tem relógio. A data vem escrita nas instruções que o aplicativo envia.'],
];

export function montar(secao) {
  cabecalho(secao, 'Modelo ou aplicativo?', 'Exercício');
  secao.append(el('p', { text: 'Para cada situação, diga de onde veio o comportamento.' }));

  const placar = el('p', { class: 'lab-nota', 'aria-live': 'polite' });
  const lista = el('ol', { class: 'lab-etapas' });
  let acertos = 0, feitas = 0;

  const desenhar = () => {
    acertos = 0; feitas = 0;
    lista.replaceChildren();
    placar.textContent = '';
    CASOS.forEach(([frase, certo, motivo]) => {
      const retorno = el('p', { style: 'margin:8px 0 0' });
      const botoes = [['modelo', 'Modelo'], ['app', 'Aplicativo']].map(([valor, rotulo]) => {
        const b = el('button', { type: 'button', class: 'lab-chip', text: rotulo, 'aria-pressed': 'false' });
        b.addEventListener('click', () => {
          for (const o of botoes) o.disabled = true;
          b.setAttribute('aria-pressed', 'true');
          const acertou = valor === certo;
          if (acertou) acertos++;
          feitas++;
          retorno.textContent = (acertou ? 'Isso. ' : `Foi o ${certo === 'app' ? 'aplicativo' : 'modelo'}. `) + motivo;
          if (feitas === CASOS.length) placar.textContent = `Você acertou ${acertos} de ${CASOS.length}.`;
        });
        return b;
      });
      lista.append(el('li', null, el('span', { text: frase }), el('div', { class: 'lab-chips' }, botoes), retorno));
    });
  };

  desenhar();
  secao.append(lista, placar,
    el('div', { class: 'acoes' }, el('button', { type: 'button', class: 'botao contorno pequeno', text: 'Recomeçar', onclick: desenhar })));
}
