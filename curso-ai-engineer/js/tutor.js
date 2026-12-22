// Tutor da aula: a pessoa escreve uma dúvida e o Claude responde com base no texto da aula.
// Só aparece quando a página consegue perguntar ao Claude (capacidade sample).

import { el } from './util.js';
import { usar, textoDoErro, erroDefinitivo } from './claude.js';

const REGRAS = `Você é o tutor de um curso de inteligência artificial em português do Brasil. O aluno aprendeu a usar ferramentas de IA por conta própria e agora estuda os fundamentos para se tornar AI Engineer.

Responda à dúvida dele sobre a aula abaixo.
- Escreva em português do Brasil, em tom de conversa, em no máximo 180 palavras.
- Use um exemplo concreto do dia a dia quando isso ajudar.
- Apoie-se no texto da aula. Se a dúvida for além dele, responda assim mesmo e avise que o assunto vai além da aula.
- Se não tiver certeza de um fato, diga isso com clareza.
- Escreva texto corrido, sem títulos, sem listas e sem Markdown.`;

export async function montarTutor(alvo, { modulo, aula, texto }) {
  const sample = await usar('sample');
  if (!sample || !alvo.isConnected) return;

  const campo = el('textarea', { id: 'tutor-pergunta', maxlength: '1200', placeholder: 'Escreva a sua dúvida sobre esta aula' });
  const saida = el('div', { class: 'resposta', 'aria-live': 'polite' });
  const perguntar = el('button', { type: 'button', class: 'botao', text: 'Perguntar ao Claude' });
  const parar = el('button', { type: 'button', class: 'botao contorno', text: 'Parar', hidden: true });
  let controle = null;

  parar.addEventListener('click', () => controle?.abort());
  perguntar.addEventListener('click', async () => {
    const duvida = campo.value.trim();
    if (!duvida) { campo.focus(); return; }
    controle = new AbortController();
    perguntar.disabled = true;
    parar.hidden = false;
    saida.classList.remove('erro');
    saida.textContent = 'Pensando…';
    const entrada = `${REGRAS}\n\n<aula modulo="${modulo}" titulo="${aula}">\n${texto.slice(0, 14000)}\n</aula>\n\n<duvida>\n${duvida}\n</duvida>`;
    try {
      const { truncated } = await sample(entrada, {
        signal: controle.signal,
        onText: ({ text }) => { saida.textContent = text; },
      });
      if (truncated) saida.textContent += '\n\n(A resposta foi cortada. Pergunte uma coisa de cada vez.)';
    } catch (e) {
      const msg = textoDoErro(e);
      saida.textContent = [e?.code === 'refused' ? '' : (e?.text || ''), msg].filter(Boolean).join('\n\n');
      if (msg) saida.classList.add('erro');
      if (erroDefinitivo(e)) { perguntar.hidden = true; campo.disabled = true; }
    } finally {
      perguntar.disabled = false;
      parar.hidden = true;
    }
  });

  alvo.append(el('section', { class: 'tutor', 'aria-labelledby': 'tutor-titulo' },
    el('h2', { id: 'tutor-titulo', text: 'Ficou com dúvida?' }),
    el('p', { text: 'Pergunte e o Claude responde com base nesta aula. A resposta usa o Claude da sua conta.' }),
    el('label', { class: 'so-leitor', for: 'tutor-pergunta', text: 'Sua dúvida sobre esta aula' }),
    campo,
    el('div', { class: 'acoes' }, perguntar, parar),
    saida));
}
