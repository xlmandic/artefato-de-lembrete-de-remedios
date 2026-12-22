// Caderno de engenheiro: uma anotação por módulo, guardada junto com o progresso.
// Com o Claude disponível, a pessoa pode pedir que ele aponte os furos da explicação dela.

import { el } from './util.js';
import { usar, textoDoErro, erroDefinitivo } from './claude.js';

const LIMITE = 6000;

const PEDIDO = `Você é o tutor de um curso de inteligência artificial em português do Brasil. O aluno escreveu, com as próprias palavras, o que entendeu de um módulo. Leia e ajude-o a enxergar o que falta.

Responda em português do Brasil, em tom de conversa, com no máximo 170 palavras, em texto corrido, sem títulos, sem listas e sem Markdown. Siga esta ordem: diga em uma frase o que ele acertou; aponte até dois erros ou confusões, se houver, explicando o certo; aponte até duas ideias importantes do módulo que ficaram de fora; termine com uma pergunta que o faça pensar. Se a anotação estiver muito boa, diga isso sem inventar defeito.`;

export async function montarCaderno(alvo, { curso, store, foco }) {
  const sample = await usar('sample');
  if (!alvo.isConnected) return;
  let controle = null;

  curso.modulos.forEach((m, i) => {
    const id = 'caderno-' + m.id;
    const campo = el('textarea', { id, maxlength: String(LIMITE), rows: '5', placeholder: 'O que aprendi, o que me surpreendeu, o que ainda não entendi' });
    campo.value = store.nota(m.id);
    const estado = el('span', { class: 'caderno-estado', 'aria-live': 'polite' });
    const saida = el('div', { class: 'resposta', 'aria-live': 'polite' });

    let relogio = null;
    const salvar = () => { store.registrarNota(m.id, campo.value.trim()); estado.textContent = 'Anotação salva'; };
    campo.addEventListener('input', () => {
      estado.textContent = 'Salvando…';
      clearTimeout(relogio);
      relogio = setTimeout(salvar, 800);
    });
    campo.addEventListener('blur', () => { if (relogio) { clearTimeout(relogio); relogio = null; salvar(); } });

    const acoes = el('div', { class: 'acoes' }, estado);
    if (sample) {
      const pedir = el('button', { type: 'button', class: 'botao contorno pequeno', text: 'Pedir ao Claude para apontar os furos' });
      const parar = el('button', { type: 'button', class: 'botao contorno pequeno', text: 'Parar', hidden: true });
      parar.addEventListener('click', () => controle?.abort());
      pedir.addEventListener('click', async () => {
        const texto = campo.value.trim();
        if (texto.length < 40) {
          saida.classList.remove('erro');
          saida.textContent = 'Escreva pelo menos algumas frases com a sua explicação do módulo.';
          campo.focus();
          return;
        }
        controle = new AbortController();
        pedir.disabled = true;
        parar.hidden = false;
        saida.classList.remove('erro');
        saida.textContent = 'Lendo a sua anotação…';
        const entrada = `${PEDIDO}\n\n<modulo numero="${i + 1}" titulo="${m.titulo}">\nObjetivos do módulo:\n${m.objetivos.map(o => '- ' + o).join('\n')}\nAulas:\n${m.aulas.map(a => '- ' + a.titulo).join('\n')}\n</modulo>\n\n<anotacao_do_aluno>\n${texto}\n</anotacao_do_aluno>`;
        try {
          await sample(entrada, { signal: controle.signal, cache: false, onText: ({ text }) => { saida.textContent = text; } });
        } catch (e) {
          const msg = textoDoErro(e);
          saida.textContent = [e?.code === 'refused' ? '' : (e?.text || ''), msg].filter(Boolean).join('\n\n');
          if (msg) saida.classList.add('erro');
          if (erroDefinitivo(e)) pedir.hidden = true;
        } finally {
          pedir.disabled = false;
          parar.hidden = true;
        }
      });
      acoes.prepend(pedir, parar);
    }

    alvo.append(el('section', { class: 'caderno-bloco' },
      el('label', { for: id }, el('span', { class: 'caderno-n', text: `Módulo ${i + 1}` }), ' ', m.titulo),
      campo, acoes, saida));
    if (foco === m.id) setTimeout(() => { campo.scrollIntoView({ block: 'center' }); campo.focus({ preventScroll: true }); }, 60);
  });
}
