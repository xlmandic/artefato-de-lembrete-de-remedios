// Peças comuns dos gráficos dos laboratórios de simulação.
// Os gráficos são desenhados em SVG na largura real da caixa, para o texto ficar
// do mesmo tamanho no celular e no computador.

/** Chama desenhar(largura) agora e sempre que a caixa mudar de largura. */
export function observarLargura(caixa, desenhar) {
  let ultima = 0;
  const medir = () => {
    const w = Math.round(caixa.getBoundingClientRect().width);
    if (w > 0 && Math.abs(w - ultima) >= 2) { ultima = w; desenhar(w); }
  };
  if ('ResizeObserver' in window) new ResizeObserver(medir).observe(caixa);
  else window.addEventListener('resize', medir);
  medir();
  if (!ultima) desenhar(336); // a caixa ainda não está na página: começa na largura de um celular
  return () => ultima || 336;
}

/** Escala linear: devolve a função que leva um valor do domínio para a tela. */
export function escala(d0, d1, r0, r1) {
  const k = (r1 - r0) / (d1 - d0);
  return v => r0 + (v - d0) * k;
}

/** Barra horizontal com a ponta do dado arredondada e a base reta. */
export function barra(x, y, largura, altura, raio = 4) {
  const w = Math.max(largura, 1.5);
  const r = Math.min(raio, w / 2, altura / 2);
  return `M${x},${y}h${w - r}a${r},${r} 0 0 1 ${r},${r}v${altura - 2 * r}a${r},${r} 0 0 1 ${-r},${r}h${-(w - r)}z`;
}

/** Uma só parada de tabulação para o gráfico: as setas percorrem as marcas. */
export function navegarPorSetas(caixa, total, aoAtivar, inicial = 0) {
  let i = inicial;
  caixa.tabIndex = 0;
  caixa.addEventListener('keydown', e => {
    const n = total();
    if (!n) return;
    let j = i;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % n;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + n) % n;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = n - 1;
    else return;
    e.preventDefault();
    i = j;
    aoAtivar(i);
  });
  caixa.addEventListener('focus', () => aoAtivar(i));
  return { ir(j) { i = j; } };
}

export const semMovimento = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
