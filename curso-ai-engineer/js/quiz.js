// Questionários: quiz de módulo (resposta comentada na hora), prova final (correção no fim)
// e diagnóstico (sem correção, com a opção "Não sei").
// A tentativa em andamento fica guardada no aparelho para sobreviver a uma recarga da página.

import { el, emLinha, embaralhar } from './util.js';

const CHAVE = 'curso-aie-tentativas';
let tentativas = {};
try { tentativas = JSON.parse(localStorage.getItem(CHAVE) || '{}') || {}; } catch { tentativas = {}; }
const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(tentativas)); } catch { /* segue em memória */ } };

export const exportarTentativas = () => tentativas;
export function importarTentativas(t) {
  if (t && typeof t === 'object') { tentativas = { ...t, ...tentativas }; salvar(); }
}

const NAO_SEI = -1;

function novaTentativa(perguntas, misturarPerguntas) {
  const fila = (misturarPerguntas ? embaralhar(perguntas) : perguntas).map(p => p.id);
  const ordem = {};
  for (const p of perguntas) ordem[p.id] = embaralhar(p.opcoes.map((_, i) => i));
  return { ass: perguntas.map(p => p.id).sort().join('|'), fila, ordem, escolhas: {}, entregue: false };
}

/**
 * cfg: {
 *   id, perguntas: [{id, pergunta, opcoes, correta, explicacao, aula, modulo}],
 *   modo: 'quiz' | 'prova' | 'diag', minimo (fração de acertos para passar),
 *   aoConcluir({acertos, total, passou, porModulo}),
 *   painel({acertos, total, passou, porModulo, refazer}) -> elemento com o resultado
 * }
 */
export function montarQuestionario(alvo, cfg) {
  const { perguntas, modo } = cfg;
  const porId = new Map(perguntas.map(p => [p.id, p]));
  const ass = perguntas.map(p => p.id).sort().join('|');
  let t = tentativas[cfg.id];
  if (!t || t.ass !== ass) { t = novaTentativa(perguntas, modo !== 'quiz'); tentativas[cfg.id] = t; salvar(); }

  const total = perguntas.length;
  const respondidas = () => t.fila.filter(id => id in t.escolhas).length;

  function apurar() {
    let acertos = 0;
    const porModulo = {};
    for (const p of perguntas) {
      const certo = t.escolhas[p.id] === p.correta;
      if (certo) acertos++;
      if (p.modulo) {
        const m = porModulo[p.modulo] || (porModulo[p.modulo] = { acertos: 0, total: 0 });
        m.total++;
        if (certo) m.acertos++;
      }
    }
    const minimo = Math.ceil((cfg.minimo ?? 0.7) * total);
    return { acertos, total, minimo, passou: acertos >= minimo, porModulo };
  }

  function comentar(campo, p) {
    const escolha = t.escolhas[p.id];
    for (const rotulo of campo.querySelectorAll('.opcao')) {
      const entrada = rotulo.querySelector('input');
      entrada.disabled = true;
      rotulo.classList.add('travada');
      const v = Number(entrada.value);
      if (v === p.correta) {
        rotulo.classList.add('certa');
        rotulo.append(el('span', { class: 'marca-res', text: v === escolha ? 'Você acertou' : 'Resposta certa' }));
      } else if (v === escolha) {
        rotulo.classList.add('errada');
        rotulo.append(el('span', { class: 'marca-res', text: 'Sua resposta' }));
      }
    }
    if (escolha === undefined) {
      campo.append(el('p', { class: 'explica', text: 'Você deixou esta pergunta em branco.' }));
    }
    if (p.explicacao) {
      const exp = el('p', { class: 'explica', html: emLinha(p.explicacao) });
      if (p.aula) exp.append(' ', el('a', { href: '#' + p.aula, text: 'Rever a aula' }));
      campo.append(exp);
    }
  }

  function desenhar() {
    alvo.replaceChildren();
    const lista = el('div', { class: 'perguntas' });
    const campos = new Map();
    t.fila.forEach((qid, i) => {
      const p = porId.get(qid);
      const campo = el('fieldset', { class: 'pergunta', id: 'q-' + qid },
        el('legend', null, el('span', { class: 'n', text: `Pergunta ${i + 1} de ${total}` }), el('span', { html: emLinha(p.pergunta) })));
      const opcoes = [...t.ordem[qid]];
      if (modo === 'diag') opcoes.push(NAO_SEI);
      for (const idx of opcoes) {
        const entrada = el('input', { type: 'radio', name: 'r-' + qid, value: String(idx), id: `o-${qid}-${idx === NAO_SEI ? 'ns' : idx}` });
        if (t.escolhas[qid] === idx) entrada.checked = true;
        entrada.addEventListener('change', () => escolher(qid, idx));
        campo.append(el('label', { class: 'opcao', for: entrada.id },
          entrada, el('span', { html: idx === NAO_SEI ? 'Não sei' : emLinha(p.opcoes[idx]) })));
      }
      campos.set(qid, campo);
      lista.append(campo);
    });
    alvo.append(lista);

    const barra = el('div', { class: 'quiz-barra' });
    const pe = el('div');
    alvo.append(barra, pe);

    function atualizarBarra(confirmando = false) {
      barra.replaceChildren();
      if (t.entregue) { barra.hidden = true; return; }
      const n = respondidas();
      barra.append(el('span', { text: `${n} de ${total} respondidas` }));
      if (modo === 'quiz') return;
      const faltam = total - n;
      const rotulo = modo === 'prova' ? 'Entregar a prova' : 'Ver o meu mapa';
      if (confirmando && faltam > 0) {
        barra.append(el('span', { text: `Faltam ${faltam}. Em branco conta como erro.` }),
          el('span', { class: 'acoes' },
            el('button', { type: 'button', class: 'botao pequeno contorno', text: 'Voltar às perguntas', onclick: () => atualizarBarra(false) }),
            el('button', { type: 'button', class: 'botao pequeno', text: 'Entregar assim mesmo', onclick: entregar })));
      } else {
        barra.append(el('button', {
          type: 'button', class: 'botao pequeno', text: rotulo,
          onclick: () => (faltam > 0 ? atualizarBarra(true) : entregar()),
        }));
      }
    }

    function mostrarResultado(focar) {
      const r = apurar();
      pe.replaceChildren(cfg.painel({ ...r, refazer }));
      if (focar) {
        const alvoFoco = pe.querySelector('h2');
        if (alvoFoco) { alvoFoco.tabIndex = -1; alvoFoco.focus({ preventScroll: true }); alvoFoco.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      }
    }

    function escolher(qid, idx) {
      if (t.entregue) return;
      t.escolhas[qid] = idx;
      salvar();
      if (modo === 'quiz') {
        comentar(campos.get(qid), porId.get(qid));
        if (respondidas() === total) concluir(true);
      }
      atualizarBarra();
    }

    function concluir(focar) {
      t.entregue = true;
      salvar();
      const r = apurar();
      cfg.aoConcluir?.(r);
      atualizarBarra();
      if (modo !== 'diag') mostrarResultado(focar);
    }

    function entregar() {
      concluir(true);
      if (modo === 'prova') for (const [qid, campo] of campos) comentar(campo, porId.get(qid));
    }

    function refazer() {
      t = novaTentativa(perguntas, modo !== 'quiz');
      tentativas[cfg.id] = t;
      salvar();
      desenhar();
      alvo.scrollIntoView({ block: 'start' });
    }

    // Reabre uma tentativa já respondida.
    if (modo === 'quiz') {
      for (const qid of t.fila) if (qid in t.escolhas) comentar(campos.get(qid), porId.get(qid));
      if (respondidas() === total) { t.entregue = true; mostrarResultado(false); }
    } else if (t.entregue && modo === 'prova') {
      for (const [qid, campo] of campos) comentar(campo, porId.get(qid));
      mostrarResultado(false);
    }
    atualizarBarra();
  }

  desenhar();
  return { refazer: () => { t = novaTentativa(perguntas, modo !== 'quiz'); tentativas[cfg.id] = t; salvar(); desenhar(); } };
}

/** Apaga a tentativa guardada (usado ao refazer o diagnóstico). */
export function limparTentativa(id) {
  delete tentativas[id];
  salvar();
}
