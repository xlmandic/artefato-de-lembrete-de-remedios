// Ouvir a aula: lê o texto em voz alta com a capacidade tts do artefato.
// O botão só aparece onde a leitura em voz alta está disponível.

import { el } from './util.js';
import { usar } from './claude.js';

let botaoAtual = null;
let ligado = false;

function rotular(falando) {
  if (botaoAtual) botaoAtual.textContent = falando ? 'Parar a leitura' : 'Ouvir a aula';
}

/** Parte um texto longo em pedaços de até `max` caracteres, cortando em fim de frase. */
function fatiar(texto, max = 1800) {
  const partes = [];
  let resto = texto.trim();
  while (resto.length > max) {
    let corte = resto.lastIndexOf('. ', max);
    if (corte < max / 2) corte = resto.lastIndexOf(' ', max);
    if (corte < 1) corte = max;
    partes.push(resto.slice(0, corte + 1).trim());
    resto = resto.slice(corte + 1).trim();
  }
  if (resto) partes.push(resto);
  return partes;
}

/** Linhas para ler: título, parágrafos, itens de lista e notas. Código, tabelas, figuras e laboratórios ficam de fora. */
function linhasDe(titulo, raiz) {
  const linhas = [titulo];
  const visitar = no => {
    for (const filho of no.children) {
      if (filho.matches('.lab, .bloco-codigo, .fig, .rolagem, table, pre')) continue;
      if (filho.matches('p, li, h3, h4')) {
        const t = filho.textContent.replace(/\s+/g, ' ').trim();
        if (t) linhas.push(...fatiar(t));
      } else {
        visitar(filho);
      }
    }
  };
  visitar(raiz);
  return linhas.map(text => ({ text, language: 'pt-BR' }));
}

export async function montarOuvir(alvo, titulo, raiz) {
  const tts = await usar('tts');
  if (!tts || !alvo.isConnected) return;

  const aviso = el('span', { class: 'ouvir-aviso', 'aria-live': 'polite' });
  const botao = el('button', { type: 'button', class: 'botao contorno pequeno', text: 'Ouvir a aula' });
  botaoAtual = botao;
  let falando = false;

  if (!ligado) {
    ligado = true;
    try { tts.onState?.(({ state }) => { rotular(state === 'speaking' || state === 'paused'); }); } catch { /* sem aviso de estado */ }
  }

  botao.addEventListener('click', async () => {
    aviso.textContent = '';
    if (falando) {
      try { tts.stop(); } catch { /* já parou */ }
      return;
    }
    falando = true;
    rotular(true);
    try {
      await tts.speak(linhasDe(titulo, raiz));
    } catch (e) {
      if (e?.code === 'not_granted') { botao.hidden = true; }
      else if (e?.code === 'rate_limited' || e?.code === 'busy') aviso.textContent = 'A leitura está ocupada agora. Tente de novo em instantes.';
      else if (e?.reason !== 'viewer_stopped' && e?.code !== 'cancelled' && e?.code !== 'stopped') aviso.textContent = '';
    } finally {
      falando = false;
      rotular(false);
    }
  });

  alvo.append(botao, aviso);
}

/** Interrompe a leitura ao sair da aula. */
export async function pararLeitura() {
  if (!ligado) return;
  try { (await usar('tts'))?.stop(); } catch { /* nada a parar */ }
}
