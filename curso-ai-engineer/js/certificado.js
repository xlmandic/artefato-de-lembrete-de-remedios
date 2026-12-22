// Certificado desenhado em canvas, no formato de uma folha de desenho técnico:
// moldura com zonas, lista de peças (os módulos e as notas) e carimbo.
// O mesmo desenho serve para a tela e para o arquivo PNG.

import { el, hash, fmtData } from './util.js';
import { usar } from './claude.js';

const L = 1754, A = 1240; // folha A4 deitada

const TEMAS = {
  planta: { fundo: '#17408f', grade: 'rgba(233,240,255,.09)', traco: '#e9f0ff', texto: '#e9f0ff', fraco: 'rgba(233,240,255,.72)' },
  papel: { fundo: '#ffffff', grade: 'rgba(23,64,143,.07)', traco: '#17408f', texto: '#131c2b', fraco: '#56627a' },
};

const F = {
  titulo: '"IBM Plex Sans Condensed", "Arial Narrow", Arial, sans-serif',
  texto: '"IBM Plex Serif", Georgia, serif',
  ui: '"IBM Plex Sans", Arial, sans-serif',
  mono: '"IBM Plex Mono", Menlo, monospace',
};

async function carregarFontes() {
  if (!document.fonts?.load) return;
  const pedidos = ['700 90px "IBM Plex Sans Condensed"', '600 30px "IBM Plex Sans Condensed"', '400 26px "IBM Plex Serif"',
    'italic 400 26px "IBM Plex Serif"', '400 16px "IBM Plex Mono"', '500 16px "IBM Plex Sans"', '600 16px "IBM Plex Sans"'];
  try { await Promise.all(pedidos.map(p => document.fonts.load(p))); } catch { /* usa as fontes do sistema */ }
}

function quebrar(ctx, texto, largura) {
  const linhas = [];
  let atual = '';
  for (const palavra of texto.split(/\s+/)) {
    const tentativa = atual ? atual + ' ' + palavra : palavra;
    if (ctx.measureText(tentativa).width > largura && atual) { linhas.push(atual); atual = palavra; }
    else atual = tentativa;
  }
  if (atual) linhas.push(atual);
  return linhas;
}

function espacar(ctx, px) { if ('letterSpacing' in ctx) ctx.letterSpacing = px + 'px'; }

export function textoDoCertificado(d) {
  const pct = Math.round(100 * d.prova.melhor / d.prova.total);
  return `concluiu o curso livre ${d.curso}, com ${d.modulos.length} módulos e carga horária estimada de ${d.horas} horas, validou todos os módulos e foi aprovado na prova final com ${pct}% de acertos.`;
}

export function numeroDoDesenho(d) {
  return 'AIE-' + (1000 + hash(`${d.nome}|${d.data}|${d.prova.melhor}`) % 9000);
}

function desenhar(canvas, d, nomeTema, escala) {
  const t = TEMAS[nomeTema] || TEMAS.planta;
  canvas.width = Math.round(L * escala);
  canvas.height = Math.round(A * escala);
  const c = canvas.getContext('2d');
  c.setTransform(escala, 0, 0, escala, 0, 0);
  c.textBaseline = 'alphabetic';
  espacar(c, 0);

  // Fundo e malha
  c.fillStyle = t.fundo;
  c.fillRect(0, 0, L, A);
  c.strokeStyle = t.grade;
  c.lineWidth = 1;
  c.beginPath();
  for (let x = 60; x <= L - 60; x += 40) { c.moveTo(x + .5, 60); c.lineTo(x + .5, A - 60); }
  for (let y = 60; y <= A - 60; y += 40) { c.moveTo(60, y + .5); c.lineTo(L - 60, y + .5); }
  c.stroke();

  // Moldura e zonas
  c.strokeStyle = t.traco;
  c.lineWidth = 1;
  c.strokeRect(28.5, 28.5, L - 57, A - 57);
  c.lineWidth = 3;
  c.strokeRect(60, 60, L - 120, A - 120);
  c.lineWidth = 1;
  c.fillStyle = t.traco;
  c.font = `500 15px ${F.ui}`;
  c.textAlign = 'center';
  const colunas = 6, fileiras = 4;
  for (let i = 0; i < colunas; i++) {
    const x0 = 60 + (L - 120) * i / colunas, xm = x0 + (L - 120) / colunas / 2;
    if (i) { c.beginPath(); c.moveTo(x0 + .5, 28); c.lineTo(x0 + .5, 60); c.moveTo(x0 + .5, A - 60); c.lineTo(x0 + .5, A - 28); c.stroke(); }
    c.fillText(String(i + 1), xm, 50);
    c.fillText(String(i + 1), xm, A - 38);
  }
  for (let j = 0; j < fileiras; j++) {
    const y0 = 60 + (A - 120) * j / fileiras, ym = y0 + (A - 120) / fileiras / 2 + 5;
    if (j) { c.beginPath(); c.moveTo(28, y0 + .5); c.lineTo(60, y0 + .5); c.moveTo(L - 60, y0 + .5); c.lineTo(L - 28, y0 + .5); c.stroke(); }
    c.fillText('ABCD'[j], 44, ym);
    c.fillText('ABCD'[j], L - 44, ym);
  }

  // ---- Lado esquerdo: o texto ----
  const X = 112, LARG = 900;
  c.textAlign = 'left';
  c.fillStyle = t.texto;
  c.font = `600 31px ${F.titulo}`;
  espacar(c, 5);
  c.fillText('CERTIFICADO DE CONCLUSÃO', X, 168);
  espacar(c, 0);
  c.font = `400 27px ${F.texto}`;
  c.fillStyle = t.fraco;
  c.fillText('Este certificado registra que', X, 248);

  const nome = d.nome.trim() || 'Seu nome';
  let corpo = 92;
  c.fillStyle = t.texto;
  do { c.font = `700 ${corpo}px ${F.titulo}`; corpo -= 2; } while (c.measureText(nome).width > LARG && corpo > 34);
  c.fillText(nome, X, 348);
  const larguraNome = Math.min(LARG, c.measureText(nome).width);

  // cota sob o nome
  c.strokeStyle = t.traco;
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(X, 384.5); c.lineTo(X + larguraNome, 384.5);
  c.moveTo(X + .75, 374); c.lineTo(X + .75, 395);
  c.moveTo(X + larguraNome - .75, 374); c.lineTo(X + larguraNome - .75, 395);
  c.stroke();

  c.font = `400 28px ${F.texto}`;
  c.fillStyle = t.texto;
  let y = 452;
  for (const linha of quebrar(c, textoDoCertificado(d), LARG)) { c.fillText(linha, X, y); y += 43; }
  c.font = `italic 400 25px ${F.texto}`;
  c.fillStyle = t.fraco;
  c.fillText(`Concluído em ${fmtData(d.data)}.`, X, y + 16);

  // ---- Esquema: o que foi estudado ----
  const ey = 730;
  c.font = `600 19px ${F.titulo}`;
  c.fillStyle = t.fraco;
  espacar(c, 2);
  c.fillText('ESQUEMA DE UM SISTEMA DE IA', X, ey - 26);
  espacar(c, 0);
  c.strokeStyle = t.traco;
  c.fillStyle = t.texto;
  c.lineWidth = 1.5;
  const caixa = (x, y0, w, h, titulo, sub, balao) => {
    c.strokeRect(x + .5, y0 + .5, w, h);
    c.textAlign = 'center';
    c.font = `600 20px ${F.titulo}`;
    c.fillStyle = t.texto;
    c.fillText(titulo, x + w / 2, y0 + (sub ? h / 2 - 2 : h / 2 + 7));
    if (sub) { c.font = `400 14px ${F.ui}`; c.fillStyle = t.fraco; c.fillText(sub, x + w / 2, y0 + h / 2 + 19); }
    if (balao) {
      c.beginPath(); c.arc(x + w - 2, y0 + 2, 15, 0, Math.PI * 2);
      c.fillStyle = t.fundo; c.fill(); c.stroke();
      c.fillStyle = t.texto; c.font = `600 14px ${F.ui}`; c.fillText(balao, x + w - 2, y0 + 7);
    }
    c.textAlign = 'left';
  };
  const seta = (x1, y1, x2, y2) => {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    const ang = Math.atan2(y2 - y1, x2 - x1);
    c.beginPath();
    c.moveTo(x2, y2);
    c.lineTo(x2 - 11 * Math.cos(ang - .42), y2 - 11 * Math.sin(ang - .42));
    c.lineTo(x2 - 11 * Math.cos(ang + .42), y2 - 11 * Math.sin(ang + .42));
    c.closePath(); c.fillStyle = t.traco; c.fill();
  };
  // moldura tracejada: segurança
  c.setLineDash([7, 6]);
  c.strokeRect(X + .5, ey + .5, 900, 318);
  c.setLineDash([]);
  c.font = `400 14px ${F.ui}`; c.fillStyle = t.fraco;
  c.fillText('Segurança e privacidade em volta de tudo', X + 14, ey + 306);
  c.beginPath(); c.arc(X + 900, ey, 15, 0, Math.PI * 2); c.fillStyle = t.fundo; c.fill(); c.stroke();
  c.fillStyle = t.texto; c.font = `600 14px ${F.ui}`; c.textAlign = 'center'; c.fillText('11', X + 900, ey + 5); c.textAlign = 'left';

  caixa(X + 28, ey + 44, 150, 70, 'Pedido', 'da pessoa', '');
  caixa(X + 240, ey + 44, 190, 70, 'Prompt', 'instruções e exemplos', '5');
  caixa(X + 500, ey + 44, 170, 70, 'Modelo', 'via API', '7');
  caixa(X + 722, ey + 44, 150, 70, 'Resposta', '', '');
  caixa(X + 240, ey + 176, 190, 70, 'Documentos', 'busca e RAG', '8');
  caixa(X + 500, ey + 176, 170, 70, 'Ferramentas', 'agentes e MCP', '9');
  caixa(X + 722, ey + 176, 150, 70, 'Avaliação', 'evals', '10');
  seta(X + 178, ey + 79, X + 238, ey + 79);
  seta(X + 430, ey + 79, X + 498, ey + 79);
  seta(X + 670, ey + 79, X + 720, ey + 79);
  seta(X + 335, ey + 176, X + 335, ey + 116);
  seta(X + 585, ey + 116, X + 585, ey + 174);
  seta(X + 797, ey + 114, X + 797, ey + 174);

  // ---- Lado direito: lista de peças ----
  const TX = 1080, TW = L - 100 - TX, linhaH = 37;
  let ty = 104;
  c.font = `600 19px ${F.titulo}`; c.fillStyle = t.fraco;
  espacar(c, 2);
  c.fillText('LISTA DE PEÇAS', TX, ty + 22);
  espacar(c, 0);
  ty += 38;
  c.strokeStyle = t.traco; c.lineWidth = 1.5;
  c.strokeRect(TX + .5, ty + .5, TW, linhaH * (d.modulos.length + 1));
  c.lineWidth = 1;
  const colItem = 62, colNota = 96;
  c.beginPath();
  c.moveTo(TX + colItem + .5, ty); c.lineTo(TX + colItem + .5, ty + linhaH * (d.modulos.length + 1));
  c.moveTo(TX + TW - colNota + .5, ty); c.lineTo(TX + TW - colNota + .5, ty + linhaH * (d.modulos.length + 1));
  c.stroke();
  c.font = `600 15px ${F.ui}`; c.fillStyle = t.texto;
  c.fillText('Item', TX + 14, ty + 24);
  c.fillText('Módulo', TX + colItem + 14, ty + 24);
  c.fillText('Quiz', TX + TW - colNota + 14, ty + 24);
  d.modulos.forEach((m, i) => {
    const ly = ty + linhaH * (i + 1);
    c.beginPath(); c.moveTo(TX, ly + .5); c.lineTo(TX + TW, ly + .5); c.stroke();
    c.font = `500 16px ${F.mono}`; c.fillStyle = t.texto;
    c.fillText(String(m.n).padStart(2, '0'), TX + 14, ly + 24);
    c.fillText(m.nota ? `${m.nota.melhor}/${m.nota.total}` : '', TX + TW - colNota + 14, ly + 24);
    let corpoM = 17;
    do { c.font = `400 ${corpoM}px ${F.ui}`; corpoM -= 1; } while (c.measureText(m.titulo).width > TW - colItem - colNota - 26 && corpoM > 11);
    c.fillText(m.titulo, TX + colItem + 14, ly + 24);
  });

  // ---- Carimbo ----
  const CY = ty + linhaH * (d.modulos.length + 1) + 40;
  const CH = A - 100 - CY;
  const linhas = 5, lh = CH / linhas;
  c.lineWidth = 2;
  c.strokeRect(TX + .5, CY + .5, TW, CH);
  c.lineWidth = 1;
  c.beginPath();
  for (let i = 1; i < linhas; i++) { c.moveTo(TX, CY + lh * i + .5); c.lineTo(TX + TW, CY + lh * i + .5); }
  c.moveTo(TX + TW / 2 + .5, CY + lh * 2); c.lineTo(TX + TW / 2 + .5, CY + lh * 4);
  c.stroke();
  const celula = (x, yb, rotulo, valor, largura) => {
    c.font = `500 13px ${F.ui}`; c.fillStyle = t.fraco;
    espacar(c, 1);
    c.fillText(rotulo.toUpperCase(), x + 12, yb + 20);
    espacar(c, 0);
    let corpoV = 23;
    do { c.font = `600 ${corpoV}px ${F.titulo}`; corpoV -= 1; } while (c.measureText(valor).width > largura - 24 && corpoV > 12);
    c.fillStyle = t.texto;
    c.fillText(valor, x + 12, yb + lh - 13);
  };
  const pct = Math.round(100 * d.prova.melhor / d.prova.total);
  celula(TX, CY, 'Curso', d.curso, TW);
  celula(TX, CY + lh, 'Aluno', nome, TW);
  celula(TX, CY + lh * 2, 'Carga horária estimada', `${d.horas} horas`, TW / 2);
  celula(TX + TW / 2, CY + lh * 2, 'Prova final', `${d.prova.melhor}/${d.prova.total} (${pct}%)`, TW / 2);
  celula(TX, CY + lh * 3, 'Data', new Intl.DateTimeFormat('pt-BR').format(new Date(d.data)), TW / 2);
  celula(TX + TW / 2, CY + lh * 3, 'Desenho nº', numeroDoDesenho(d), TW / 2);
  celula(TX, CY + lh * 4, 'Instrutor', 'Claude, assistente de IA', TW);

  // Nota de rodapé
  c.font = `400 15px ${F.ui}`; c.fillStyle = t.fraco; c.textAlign = 'left';
  c.fillText('Curso livre de estudo pessoal, escrito com o Claude. Não é certificação oficial da Anthropic nem de instituição de ensino.', X, A - 84);
}

export async function montarCertificado(alvo, dados) {
  const d = { ...dados };
  let tema = 'planta';
  const canvas = el('canvas', { role: 'img' });
  const nome = el('input', { id: 'cert-nome', class: 'campo', type: 'text', maxlength: '60', autocomplete: 'name', value: d.nome, placeholder: 'Nome completo' });
  const aviso = el('p', { class: 'aviso', 'aria-live': 'polite' });
  const baixar = el('button', { type: 'button', class: 'botao', text: 'Baixar o certificado em PNG', hidden: true });
  const temas = [['planta', 'Azul, para a tela'], ['papel', 'Branco, para imprimir']].map(([id, rotulo]) =>
    el('button', { type: 'button', class: 'botao contorno pequeno', text: rotulo, 'aria-pressed': String(id === tema), dataset: { tema: id } }));

  const redesenhar = () => {
    desenhar(canvas, d, tema, Math.min(2, Math.max(1, window.devicePixelRatio || 1)));
    canvas.setAttribute('aria-label', `Certificado de conclusão. Este certificado registra que ${d.nome.trim() || 'você'} ${textoDoCertificado(d)} Concluído em ${fmtData(d.data)}.`);
  };

  let relogio = null;
  nome.addEventListener('input', () => {
    d.nome = nome.value;
    redesenhar();
    clearTimeout(relogio);
    relogio = setTimeout(() => { if (d.nome.trim()) dados.aoMudarNome?.(d.nome.trim()); }, 900);
  });
  for (const b of temas) {
    b.addEventListener('click', () => {
      tema = b.dataset.tema;
      for (const o of temas) o.setAttribute('aria-pressed', String(o === b));
      redesenhar();
    });
  }

  alvo.append(
    el('div', { class: 'cert-form' }, el('label', { for: 'cert-nome', text: 'Nome no certificado' }), nome),
    el('div', { class: 'acoes', style: 'margin-bottom:14px' }, temas),
    el('div', { class: 'cert-quadro' }, canvas),
    el('div', { class: 'acoes cert-acoes' }, baixar),
    aviso,
    el('p', { class: 'aviso', text: 'Este é um certificado de curso livre, para o seu portfólio e a sua parede. Ele registra o que você estudou aqui e não equivale a um diploma ou a uma certificação profissional.' }));

  await carregarFontes();
  redesenhar();

  const downloads = await usar('downloads');
  if (!downloads) {
    aviso.textContent = 'Para guardar o certificado, faça uma captura de tela ou abra o curso dentro do Claude, onde aparece o botão de baixar.';
    return;
  }
  baixar.hidden = false;
  baixar.addEventListener('click', async () => {
    if (!d.nome.trim()) { aviso.textContent = 'Escreva o seu nome antes de baixar.'; aviso.classList.add('erro'); nome.focus(); return; }
    aviso.classList.remove('erro');
    aviso.textContent = 'Preparando o arquivo…';
    baixar.disabled = true;
    try {
      const folha = document.createElement('canvas');
      desenhar(folha, d, tema, 2);
      const blob = await new Promise((ok, falhou) => folha.toBlob(b => (b ? ok(b) : falhou(new Error('sem imagem'))), 'image/png'));
      await downloads.save({ filename: 'certificado-do-zero-a-ai-engineer.png', data: blob });
      aviso.textContent = 'Certificado baixado.';
    } catch (e) {
      aviso.textContent = e?.code === 'declined' ? 'O download foi cancelado.'
        : e?.code === 'host_unavailable' ? 'Este aplicativo não consegue salvar arquivos. Abra o curso no navegador ou no computador para baixar.'
        : 'Não deu para baixar agora. Tente de novo em instantes.';
      if (e?.code !== 'declined') aviso.classList.add('erro');
    } finally {
      baixar.disabled = false;
    }
  });
}
