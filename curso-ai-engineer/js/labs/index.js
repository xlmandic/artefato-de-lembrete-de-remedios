// Registro dos laboratórios. Cada um é um módulo que exporta montar(secao, ctx).
// Nas aulas, um laboratório entra com uma linha {{lab:nome}}.

import { el } from '../util.js';

const LABS = {
  'modelo-ou-app': () => import('./modelo-ou-app.js'),
  'treino-reta': () => import('./treino-reta.js'),
  'tokenizador': () => import('./tokenizador.js'),
  'mapa-embeddings': () => import('./mapa-embeddings.js'),
  'proximo-token': () => import('./proximo-token.js'),
  'janela-contexto': () => import('./janela-contexto.js'),
  'prompts': () => import('./prompts.js'),
  'json': () => import('./json.js'),
  'custo': () => import('./custo.js'),
  'extrator': () => import('./extrator.js'),
  'rag': () => import('./rag.js'),
  'agente': () => import('./agente.js'),
  'juiz': () => import('./juiz.js'),
  'injecao': () => import('./injecao.js'),
};

/** Título, aula de origem e resumo de cada laboratório, para a página "Laboratórios". */
export const INFO = {
  'modelo-ou-app': { titulo: 'Modelo ou aplicativo?', aula: 'm01-a5', resumo: 'Separe o que vem do modelo do que vem do aplicativo.' },
  'treino-reta': { titulo: 'Treine uma reta', aula: 'm02-a3', resumo: 'Veja o erro cair enquanto o treino ajusta dois números.' },
  'tokenizador': { titulo: 'Tokenizador', aula: 'm03-a1', resumo: 'Digite um texto e veja em quantos tokens ele se divide.' },
  'mapa-embeddings': { titulo: 'Mapa de significados', aula: 'm03-a2', resumo: 'Palavras de sentido parecido ficam perto umas das outras.' },
  'proximo-token': { titulo: 'O próximo token', aula: 'm03-a4', resumo: 'Mexa na temperatura e sorteie a continuação de uma frase.' },
  'janela-contexto': { titulo: 'Janela de contexto', aula: 'm03-a6', resumo: 'Veja mensagens antigas saírem da vista do modelo.' },
  'prompts': { titulo: 'Bancada de prompts', aula: 'm05-a2', resumo: 'Compare um pedido vago com um pedido bem montado, ao vivo.' },
  'json': { titulo: 'Leitor de JSON', aula: 'm06-a3', resumo: 'Toque nas partes de um JSON para entender a estrutura.' },
  'custo': { titulo: 'Calculadora de custo', aula: 'm07-a4', resumo: 'Tokens, preço por milhão e quanto dá no fim do mês.' },
  'extrator': { titulo: 'De texto solto a JSON', aula: 'm07-a6', resumo: 'O Claude transforma uma frase em dados estruturados.' },
  'rag': { titulo: 'RAG em miniatura', aula: 'm08-a3', resumo: 'Pergunte, veja os trechos encontrados e o prompt montado.' },
  'agente': { titulo: 'Agente com ferramentas', aula: 'm09-a3', resumo: 'Acompanhe cada chamada de ferramenta de um agente.' },
  'juiz': { titulo: 'O modelo como juiz', aula: 'm10-a4', resumo: 'Uma rubrica corrige a sua explicação.' },
  'injecao': { titulo: 'Prompt injection', aula: 'm11-a1', resumo: 'Um e-mail tenta dar ordens ao assistente.' },
};

export const nomesDeLabs = Object.keys(LABS);

export async function montarLab(alvo, nome, extra, ctx = {}) {
  const secao = el('section', { class: 'lab planta' });
  alvo.replaceWith(secao);
  const carregar = LABS[nome];
  if (!carregar) {
    secao.append(el('p', { text: `O laboratório "${nome}" ainda não existe nesta versão do curso.` }));
    return;
  }
  try {
    const mod = await carregar();
    mod.montar(secao, { ...ctx, extra });
  } catch (e) {
    console.error(e);
    secao.append(el('p', { text: 'Este laboratório não carregou. Recarregue a página para tentar de novo.' }));
  }
}
