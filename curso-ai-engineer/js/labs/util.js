// Peças comuns dos laboratórios.

import { el } from '../util.js';
import { usar, textoDoErro, erroDefinitivo } from '../claude.js';

let seq = 0;
/** Id único para ligar label e campo. */
export const novoId = prefixo => `${prefixo}-${++seq}`;

/** Cabeçalho padrão: título e o tipo ("Simulação", "Ao vivo com o Claude"...). */
export function cabecalho(secao, titulo, tipo) {
  const id = novoId('lab-t');
  secao.setAttribute('aria-labelledby', id);
  secao.append(el('header', { class: 'lab-topo' },
    el('h3', { id, text: titulo }),
    tipo ? el('span', { class: 'lab-tipo', text: tipo }) : null));
}

/** Campo com rótulo. Devolve {caixa, campo}. */
export function campo(rotulo, tipo, attrs = {}) {
  const id = novoId('lab-c');
  const entrada = tipo === 'textarea' ? el('textarea', { id, ...attrs })
    : tipo === 'select' ? el('select', { id, ...attrs })
    : el('input', { id, type: tipo, ...attrs });
  const caixa = el('div', null, el('label', { for: id, text: rotulo }), entrada);
  return { caixa, campo: entrada };
}

export function botao(texto, aoClicar, classe = '') {
  return el('button', { type: 'button', class: `botao ${classe}`.trim(), text: texto, onclick: aoClicar });
}

/**
 * Liga um botão a uma chamada ao Claude (capacidade sample), com espera, parar e erros.
 * opcoes: {
 *   botao, saida,
 *   preparar() -> {entrada, opcoes} | null   monta o pedido na hora do clique (null cancela)
 *   json                                     true: usa sample.json e entrega o valor em aoTerminar
 *   espera                                   texto enquanto o Claude pensa (padrão "Pensando…")
 *   requisito(sample) -> boolean             condição extra para oferecer o botão (ex.: ferramentas)
 *   aoComecar(), aoTerminar(resultado), aoFalhar(erro)
 *   semClaude(erro?)                         chamado quando não dá para usar o Claude nesta visita
 * }
 * O botão deve nascer escondido (hidden): ele só aparece quando o Claude está disponível.
 * Se sample não existir nesta visita, chama opcoes.semClaude() e devolve false.
 */
export async function ligarClaude(secao, opcoes) {
  const sample = await usar('sample');
  let serve = !!sample;
  if (serve && opcoes.requisito) {
    try { serve = !!(await opcoes.requisito(sample)); } catch { serve = false; }
  }
  if (!serve) {
    opcoes.semClaude?.();
    return false;
  }
  let controle = null;
  const parar = botao('Parar', () => controle?.abort(), 'contorno');
  parar.hidden = true;
  opcoes.botao.after(parar);
  opcoes.botao.hidden = false;
  opcoes.botao.addEventListener('click', async () => {
    const pedido = opcoes.preparar();
    if (!pedido) return;
    controle = new AbortController();
    opcoes.botao.disabled = true;
    parar.hidden = false;
    opcoes.saida.classList.remove('erro');
    opcoes.saida.setAttribute('aria-busy', 'true');
    opcoes.aoComecar?.();
    opcoes.saida.textContent = opcoes.espera || 'Pensando…';
    try {
      const extras = { signal: controle.signal, ...(pedido.opcoes || {}) };
      const resultado = opcoes.json
        ? await sample.json(pedido.entrada, extras)
        : await sample(pedido.entrada, { onText: ({ text }) => { opcoes.saida.textContent = text; }, ...extras });
      if (opcoes.json) opcoes.saida.textContent = '';
      opcoes.aoTerminar?.(resultado);
    } catch (e) {
      const msg = textoDoErro(e);
      opcoes.saida.textContent = [e?.code === 'refused' ? '' : (e?.text || ''), msg].filter(Boolean).join('\n\n');
      if (msg) opcoes.saida.classList.add('erro');
      opcoes.aoFalhar?.(e);
      if (erroDefinitivo(e)) { opcoes.botao.hidden = true; opcoes.semClaude?.(e); }
    } finally {
      opcoes.saida.removeAttribute('aria-busy');
      opcoes.botao.disabled = false;
      parar.hidden = true;
    }
  });
  return true;
}

/** Texto padrão quando o Claude não está disponível na página. */
export const SEM_CLAUDE = 'A parte ao vivo usa o Claude da sua conta e só funciona com o curso aberto dentro do Claude. Aqui você vê o exemplo pronto.';

/** Frase para a nota do laboratório quando o Claude não pode ser usado (com o motivo, se houver). */
export function avisoSemClaude(erro) {
  if (erro?.code === 'not_granted') {
    return 'A página não tem permissão para usar o Claude nesta visita. Se você recusou o pedido sem querer, recarregue a página para ele aparecer de novo. Enquanto isso, fica o exemplo pronto.';
  }
  const motivo = erro ? textoDoErro(erro) : '';
  return motivo ? `${motivo} Enquanto isso, fica o exemplo pronto.` : SEM_CLAUDE;
}

/**
 * Caixa de saída com um rótulo em cima que diz o que é o texto: um exemplo pronto ou a resposta do Claude.
 * Devolve { caixa, rotulo, saida, exemplo(texto?, rotulo?), aoVivo(rotulo?), aposErro(erro, rotulo?) }.
 */
export function quadroDeSaida(textoExemplo = '', { prosa = true, rotuloExemplo = 'Exemplo de resposta', rotuloVivo = 'Resposta do Claude' } = {}) {
  const rotulo = el('p', { class: 'vivo-rotulo', text: rotuloExemplo });
  const saida = el('div', { class: 'lab-saida' + (prosa ? ' prosa' : ''), 'aria-live': 'polite', text: textoExemplo });
  return {
    caixa: el('div', { class: 'vivo-quadro' }, rotulo, saida),
    rotulo,
    saida,
    exemplo(texto = textoExemplo, nome = rotuloExemplo) {
      rotulo.textContent = nome;
      saida.classList.remove('erro');
      saida.textContent = texto;
    },
    aoVivo(nome = rotuloVivo) { rotulo.textContent = nome; },
    /** Ajusta o rótulo depois de um erro. Devolve false se a caixa ficou vazia (o laboratório decide o que mostrar). */
    aposErro(erro, nomeVivo = rotuloVivo) {
      if (!saida.textContent) return false;
      rotulo.textContent = erro?.text && erro.code !== 'invalid_json' ? `${nomeVivo}, interrompida` : erro?.code === 'invalid_json' ? `${nomeVivo}, fora do formato` : 'Sem resposta desta vez';
      return true;
    },
  };
}
