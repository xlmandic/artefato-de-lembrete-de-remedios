// Do zero a AI Engineer — navegação e telas.
// Cada tela tem um nome simples no endereço: #inicio, #m03, #m03-a2, #m03-pratica, #m03-quiz,
// #diagnostico, #prova, #certificado, #glossario, #guia, #guia-claude...

import { $, el, hash, plural, semAcento, fmtData } from './util.js';
import { store } from './store.js';
import { dividir, renderizar } from './md.js';
import { montarQuestionario, exportarTentativas, importarTentativas, limparTentativa } from './quiz.js';
import { montarTutor } from './tutor.js';
import { montarCertificado } from './certificado.js';
import { montarLab, INFO as LABS } from './labs/index.js';
import { montarCaderno } from './caderno.js';
import { montarOuvir, pararLeitura } from './ouvir.js';

const principal = $('#conteudo');
const trilha = $('#trilha');
let curso = null;
let vez = 0;
let rota = { tipo: 'inicio' };
let refazendoDiag = false;
let focoCaderno = null;

// ---------- Arquivos do curso ----------
const arquivos = new Map();
function pegar(caminho, tipo = 'text') {
  if (!arquivos.has(caminho)) {
    arquivos.set(caminho, fetch(caminho).then(r => {
      if (!r.ok) throw new Error(`${caminho} (${r.status})`);
      return tipo === 'json' ? r.json() : r.text();
    }).catch(e => { arquivos.delete(caminho); throw e; }));
  }
  return arquivos.get(caminho);
}

// A biblioteca de Markdown (marked) vem do cdnjs; se a rede não deixar, de outro CDN; por fim, da cópia em js/vendor/.
const FONTES_MARKED = [
  'https://cdnjs.cloudflare.com/ajax/libs/marked/12.0.2/marked.min.js',
  'https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js',
  'js/vendor/marked.min.js',
];
function carregarScript(src, limite = 5000) {
  return new Promise(pronto => {
    const s = document.createElement('script');
    let acabou = false;
    const fim = () => { if (!acabou) { acabou = true; pronto(!!window.marked); } };
    s.src = src;
    s.onload = s.onerror = fim;
    setTimeout(fim, limite);
    document.head.append(s);
  });
}
let esperaMarked = null;
function garantirMarked() {
  if (window.marked) return Promise.resolve();
  esperaMarked ??= (async () => {
    for (const src of FONTES_MARKED) {
      if (window.marked || await carregarScript(src)) return;
    }
  })();
  return esperaMarked;
}

const partesDoModulo = async m => dividir(await pegar(`conteudo/${m.id}.md`));
const quizDoModulo = m => pegar(`conteudo/${m.id}.quiz.json`, 'json');

// ---------- Contas de progresso ----------
const doisDigitos = n => String(n).padStart(2, '0');
const numero = m => curso.modulos.indexOf(m) + 1;
const moduloPorId = id => curso.modulos.find(m => m.id === id);
const minimoDe = total => Math.ceil(curso.nota_minima * total);
const feitas = m => m.aulas.filter(a => store.aulaFeita(a.id)).length;
const validado = m => { const q = store.quiz(m.id); return !!q && q.melhor >= minimoDe(q.total); };
const validados = () => curso.modulos.filter(validado).length;
const provaOk = () => { const p = store.estado.prova; return !!p && p.melhor >= minimoDe(p.total); };
const totalAulas = () => curso.modulos.reduce((s, m) => s + m.aulas.length, 0);

function progresso() {
  let ok = 0;
  for (const m of curso.modulos) ok += validado(m) ? m.aulas.length : feitas(m);
  const tot = totalAulas();
  return { ok, tot, pct: tot ? Math.round(100 * ok / tot) : 0 };
}

function cargaHoras() {
  let min = 60; // prova final
  for (const m of curso.modulos) {
    min += m.pratica_min + 10;
    for (const a of m.aulas) min += a.min;
  }
  return Math.round(min / 60);
}

function proximoPasso() {
  for (const m of curso.modulos) {
    if (validado(m)) continue;
    const a = m.aulas.find(x => !store.aulaFeita(x.id));
    if (a) return { hash: a.id, rotulo: `Módulo ${numero(m)}, ${a.titulo}` };
    return { hash: `${m.id}-quiz`, rotulo: `Quiz do módulo ${numero(m)}` };
  }
  if (!provaOk()) return { hash: 'prova', rotulo: 'Prova final' };
  return { hash: 'certificado', rotulo: 'Seu certificado' };
}

// ---------- Peças de tela ----------
function caixas(m) {
  const c = el('span', { class: 'caixas', 'aria-hidden': 'true' });
  const tudo = validado(m);
  for (const a of m.aulas) c.append(el('span', { class: 'caixa' + (tudo || store.aulaFeita(a.id) ? ' feita' : '') }));
  c.append(el('span', { class: 'caixa quiz' + (tudo ? ' feita' : '') }));
  return c;
}

function seloDoModulo(m) {
  const q = store.quiz(m.id);
  if (q && validado(m)) return el('span', { class: 'selo ok', text: `Validado, quiz ${q.melhor}/${q.total}` });
  if (q) return el('span', { class: 'selo rever', text: `Quiz ${q.melhor}/${q.total}` });
  const d = store.estado.diag?.modulos?.[m.id];
  if (d) return el('span', { class: 'selo neutro', text: `Diagnóstico ${d.acertos}/${d.total}` });
  return null;
}

const botao = (texto, destino, classe = '') => el('a', { class: `botao ${classe}`.trim(), href: '#' + destino, text: texto });

function pagina(classe, ...filhos) {
  return el('div', { class: 'coluna ' + (classe || '') }, ...filhos);
}

function falha(texto) {
  return pagina('', el('h1', { class: 'titulo-pagina', text: 'Não deu para abrir esta parte' }),
    el('p', { class: 'falha', text: texto }),
    el('p', null, botao('Voltar ao início', 'inicio', 'contorno')));
}

// ---------- Início ----------
function verInicio() {
  const p = progresso();
  const passo = proximoPasso();
  const e = store.estado;
  const comecou = p.ok > 0 || !!e.diag || Object.keys(e.quizzes).length > 0;

  const pecas = ['Do', ' zero', ' a', ' AI', ' Engine', 'er'];
  const titulo = el('h1', { class: 'tokens', 'aria-label': curso.titulo },
    pecas.map((t, i) => el('span', { class: 'tk', style: `--i:${i}`, 'aria-hidden': 'true' },
      el('span', { class: 'tk-t', text: t }),
      el('span', { class: 'tk-id', text: String(256 + hash(t) % 49000) }))));

  const acoes = el('div', { class: 'acoes' });
  if (!comecou) {
    acoes.append(botao('Fazer o diagnóstico', 'diagnostico'), botao('Começar pelo módulo 1', 'm01', 'contorno'));
  } else {
    acoes.append(botao(`Continuar: ${passo.rotulo}`, passo.hash));
    if (!e.diag) acoes.append(botao('Fazer o diagnóstico', 'diagnostico', 'contorno'));
  }

  const capa = el('section', { class: 'planta capa' },
    el('div', { class: 'capa-medida' }, titulo, el('p', { class: 'cota', 'aria-hidden': 'true' }, el('span', { text: `${pecas.length} tokens` }))),
    el('p', { class: 'capa-frase', text: 'Um curso para quem já usa IA todo dia e quer entender o que acontece por dentro, dos fundamentos até construir e avaliar os próprios sistemas.' }),
    acoes,
    comecou ? null : el('p', { class: 'apoio', style: 'margin:14px 0 0;font-size:14.5px', text: 'O diagnóstico tem 26 perguntas rápidas e mostra o que você já sabe e o que pulou.' }),
    el('div', { class: 'capa-base' },
      el('span'),
      el('dl', { class: 'carimbo' },
        el('div', null, el('dt', { text: 'Módulos' }), el('dd', { text: String(curso.modulos.length) })),
        el('div', null, el('dt', { text: 'Aulas' }), el('dd', { text: String(p.tot) })),
        el('div', null, el('dt', { text: 'Carga estimada' }), el('dd', { text: `${cargaHoras()} h` })),
        el('div', null, el('dt', { text: 'Validados' }), el('dd', { text: `${validados()}/${curso.modulos.length}` })))));

  const lista = el('ol', { class: 'modulos' }, curso.modulos.map(m => el('li', null,
    el('a', { class: 'modulo', href: '#' + m.id },
      el('span', { class: 'modulo-n', text: doisDigitos(numero(m)) }),
      el('div', null,
        el('h3', { class: 'modulo-titulo', text: m.titulo }),
        el('p', { class: 'modulo-resumo', text: m.resumo }),
        el('div', { class: 'modulo-pe' }, caixas(m),
          el('span', { text: `${validado(m) ? m.aulas.length : feitas(m)} de ${m.aulas.length} aulas` }), seloDoModulo(m)))))));

  const pr = e.prova;
  const final = el('ul', { class: 'guias' },
    el('li', null, el('a', { href: '#prova' }, el('strong', { text: 'Prova final' }),
      el('span', { text: provaOk() ? `Aprovado com ${pr.melhor} de ${pr.total}.` : pr ? `Melhor nota até agora: ${pr.melhor} de ${pr.total}.` : 'Libera quando os 13 módulos estiverem validados.' }))),
    el('li', null, el('a', { href: '#certificado' }, el('strong', { text: 'Certificado' }),
      el('span', { text: provaOk() ? 'Disponível. Coloque o seu nome e baixe.' : 'Sai depois da prova final.' }))));

  const guias = el('ul', { class: 'guias' }, curso.guias.map(g => el('li', null,
    el('a', { href: '#' + g.id }, el('strong', { text: g.titulo }), el('span', { text: g.resumo })))));

  return pagina('larga', capa,
    el('h2', { class: 'titulo-secao', text: 'A trilha' }),
    el('p', { class: 'apoio', text: 'Cada módulo tem aulas curtas, uma prática com as suas ferramentas e um quiz. Passar no quiz valida o módulo, mesmo que você pule aulas que já domina.' }),
    lista,
    el('h2', { class: 'titulo-secao', text: 'Prova e certificado' }), final,
    el('h2', { class: 'titulo-secao', text: 'Parte 2: guia das suas ferramentas' }),
    el('p', { class: 'apoio', text: 'Depois dos fundamentos, como tirar o máximo de cada ferramenta que você usa. Os guias ficam abertos desde já.' }),
    guias,
    el('h2', { class: 'titulo-secao', text: 'Como o curso funciona' }),
    el('ul', { class: 'como' },
      el('li', null, el('strong', { text: 'Aulas de cinco minutos' }), el('span', { text: 'Um assunto por aula, com exemplo, vocabulário e o resumo em uma frase.' })),
      el('li', null, el('strong', { text: 'Laboratórios' }), el('span', { text: 'Painéis azuis para mexer: tokens, temperatura, busca, agente. Alguns chamam o Claude de verdade.' })),
      el('li', null, el('strong', { text: 'Quiz que explica' }), el('span', { text: 'Cada resposta vem comentada e aponta a aula para rever.' })),
      el('li', null, el('strong', { text: 'Progresso salvo' }), el('span', { text: 'Fica guardado na sua conta deste artefato e neste aparelho.' }))),
    el('footer', { class: 'rodape' },
      el('p', { text: 'Curso livre de estudo pessoal, escrito com o Claude em dezembro de 2026. Nomes de modelos, preços e recursos de produtos mudam rápido: onde o texto cita um, confira a página oficial.' }),
      el('p', { text: 'Os laboratórios marcados como simulação usam dados de exemplo feitos para ensinar a ideia, e não um modelo real.' })));
}

// ---------- Módulo ----------
async function verModulo(m) {
  const n = numero(m);
  const leitura = m.aulas.reduce((s, a) => s + a.min, 0);
  const d = store.estado.diag?.modulos?.[m.id];
  const q = store.quiz(m.id);

  const capa = el('section', { class: 'planta capa-modulo' },
    el('p', { class: 'num', text: `Módulo ${n} de ${curso.modulos.length}` }),
    el('h1', { text: m.titulo }),
    el('p', { class: 'sub', text: m.subtitulo }),
    el('p', { class: 'saber', text: 'Ao final você vai saber:' }),
    el('ul', null, m.objetivos.map(o => el('li', { text: o }))));

  let dica = null;
  if (d && !validado(m)) {
    const texto = d.acertos === d.total ? 'No diagnóstico você acertou as perguntas deste módulo. Se quiser ganhar tempo, vá direto ao quiz.'
      : d.acertos > 0 ? 'No diagnóstico você acertou parte das perguntas deste módulo. Vale ler as aulas com atenção.'
      : 'No diagnóstico este módulo apareceu como lacuna. Comece por aqui, sem pressa.';
    dica = el('aside', { class: 'nota nota-pratica' }, el('p', { class: 'nota-rotulo', text: 'Seu diagnóstico' }), el('p', { text: texto }));
  }

  const itens = m.aulas.map(a => el('li', null, el('a', { href: '#' + a.id },
    el('span', { text: a.titulo }),
    el('span', { class: 'estado' + (store.aulaFeita(a.id) ? ' feita' : ''), text: store.aulaFeita(a.id) ? 'Concluída' : `${a.min} min` }))));

  return pagina('',
    capa, dica,
    el('p', { class: 'meta', text: `${plural(m.aulas.length, 'aula', 'aulas')}, cerca de ${leitura} min de leitura e ${m.pratica_min >= 120 ? Math.round(m.pratica_min / 60) + ' h' : m.pratica_min + ' min'} de prática.` }),
    el('ol', { class: 'lista-aulas' }, itens),
    el('ul', { class: 'guias', style: 'border-top:0' },
      el('li', null, el('a', { href: `#${m.id}-pratica` }, el('strong', { text: 'Mão na massa' }), el('span', { text: 'A prática do módulo, com as ferramentas que você já tem.' }))),
      el('li', null, el('a', { href: `#${m.id}-quiz` }, el('strong', { text: 'Quiz do módulo' }),
        el('span', { text: q ? `Sua melhor nota: ${q.melhor} de ${q.total}.${validado(m) ? ' Módulo validado.' : ''}` : 'Acerte pelo menos 70% para validar o módulo.' })))),
    el('div', { class: 'aula-pe' },
      n > 1 ? botao(`Módulo ${n - 1}`, curso.modulos[n - 2].id, 'contorno') : botao('Início', 'inicio', 'contorno'),
      botao(feitas(m) ? 'Continuar o módulo' : 'Começar o módulo', (m.aulas.find(a => !store.aulaFeita(a.id)) || m.aulas[0]).id)));
}

// ---------- Aula ----------
async function verAula(m, id) {
  const i = m.aulas.findIndex(a => a.id === id);
  if (i < 0) return verModulo(m);
  const a = m.aulas[i];
  await garantirMarked();
  const md = (await partesDoModulo(m)).get(a.id);
  if (!md) return falha('O texto desta aula não foi encontrado.');

  const anterior = i > 0 ? m.aulas[i - 1] : null;
  const destino = i < m.aulas.length - 1 ? m.aulas[i + 1].id : `${m.id}-pratica`;
  const seguir = el('button', {
    type: 'button', class: 'botao',
    text: i < m.aulas.length - 1 ? 'Concluir e ir para a próxima aula' : 'Concluir e ir para a prática',
    onclick: () => { store.concluirAula(a.id); location.hash = destino; },
  });

  const corpo = renderizar(md);
  const ouvir = el('div', { class: 'ouvir' });
  const no = pagina('',
    el('a', { class: 'migalha', href: '#' + m.id, text: `Módulo ${numero(m)}, ${m.titulo}` }),
    el('h1', { class: 'titulo-pagina', text: a.titulo }),
    el('p', { class: 'meta', text: `Aula ${i + 1} de ${m.aulas.length}, ${a.min} min${store.aulaFeita(a.id) ? ', concluída' : ''}` }),
    ouvir, corpo);
  montarOuvir(ouvir, a.titulo, corpo);
  const tutor = el('div');
  no.append(tutor,
    el('div', { class: 'aula-pe' },
      anterior ? botao('Aula anterior', anterior.id, 'contorno') : botao('Voltar ao módulo', m.id, 'contorno'),
      seguir));
  montarTutor(tutor, { modulo: m.titulo, aula: a.titulo, texto: md });
  return no;
}

// ---------- Prática ----------
async function verPratica(m) {
  await garantirMarked();
  const md = (await partesDoModulo(m)).get(`${m.id}-pratica`);
  return pagina('',
    el('a', { class: 'migalha', href: '#' + m.id, text: `Módulo ${numero(m)}, ${m.titulo}` }),
    el('h1', { class: 'titulo-pagina', text: 'Mão na massa' }),
    el('p', { class: 'meta', text: m.pratica_min >= 120 ? `Reserve umas ${Math.round(m.pratica_min / 60)} horas, em mais de um dia.` : `Reserve uns ${m.pratica_min} minutos.` }),
    md ? renderizar(md) : el('p', { class: 'apoio', text: 'A prática deste módulo ainda não foi escrita.' }),
    el('p', null, el('a', { href: '#caderno', onclick: () => { focoCaderno = m.id; }, text: 'Anotar no meu caderno o que aprendi neste módulo' })),
    el('div', { class: 'aula-pe' },
      botao('Voltar às aulas', m.id, 'contorno'),
      botao('Ir para o quiz', `${m.id}-quiz`)));
}

// ---------- Quiz ----------
async function verQuiz(m) {
  const dados = await quizDoModulo(m);
  const n = numero(m);
  const perguntas = dados.quiz.map(q => ({ ...q, modulo: m.id }));
  const minimo = minimoDe(perguntas.length);
  const depois = n < curso.modulos.length
    ? { hash: curso.modulos[n].id, rotulo: `Ir para o módulo ${n + 1}` }
    : { hash: 'prova', rotulo: 'Ir para a prova final' };
  const area = el('div');
  const no = pagina('',
    el('a', { class: 'migalha', href: '#' + m.id, text: `Módulo ${n}, ${m.titulo}` }),
    el('h1', { class: 'titulo-pagina', text: 'Quiz do módulo' }),
    el('p', { class: 'apoio', text: `São ${perguntas.length} perguntas. Cada resposta é comentada na hora. Para validar o módulo, acerte pelo menos ${minimo}.` }),
    area);
  montarQuestionario(area, {
    id: 'quiz-' + m.id, perguntas, modo: 'quiz', minimo: curso.nota_minima,
    aoConcluir: r => store.registrarQuiz(m.id, r.acertos, r.total),
    painel: r => el('section', { class: 'resultado ' + (r.passou ? 'passou' : 'nao-passou') },
      el('h2', { text: r.passou ? 'Módulo validado' : `${r.acertos} de ${r.total}` }),
      el('p', { text: r.passou
        ? `Você acertou ${r.acertos} de ${r.total}.`
        : `Para validar o módulo é preciso acertar ${r.minimo}. Releia as aulas apontadas nas respostas e tente de novo: as perguntas voltam em outra ordem.` }),
      el('div', { class: 'acoes' },
        r.passou ? botao(depois.rotulo, depois.hash) : el('button', { type: 'button', class: 'botao', text: 'Tentar de novo', onclick: r.refazer }),
        r.passou ? el('button', { type: 'button', class: 'botao contorno', text: 'Refazer o quiz', onclick: r.refazer }) : botao('Voltar ao módulo', m.id, 'contorno'))),
  });
  return no;
}

// ---------- Diagnóstico ----------
function mapaDoDiagnostico(d) {
  const linhas = curso.modulos.map(m => {
    const r = d.modulos[m.id] || { acertos: 0, total: 0 };
    const [classe, texto] = r.total && r.acertos === r.total ? ['ok', 'Você já tem a base']
      : r.acertos > 0 ? ['neutro', 'Vale revisar'] : ['rever', 'Lacuna'];
    return el('li', null,
      el('span', { class: 'n', text: doisDigitos(numero(m)) }),
      el('a', { href: '#' + m.id, text: m.titulo }),
      el('span', null, el('span', { class: 'selo ' + classe, text: texto }), ` ${r.acertos}/${r.total}`));
  });
  const base = curso.modulos.filter(m => { const r = d.modulos[m.id]; return r && r.total && r.acertos === r.total; }).length;
  const lacunas = curso.modulos.filter(m => !(d.modulos[m.id]?.acertos > 0)).length;
  const primeiro = curso.modulos.find(m => { const r = d.modulos[m.id]; return !r || r.acertos < r.total; });
  return [
    el('p', { class: 'apoio', text: `Feito em ${fmtData(d.ts)}. Você mostrou base em ${plural(base, 'módulo', 'módulos')} e tem lacuna em ${lacunas}.` }),
    el('ul', { class: 'mapa' }, linhas),
    el('p', { class: 'apoio', style: 'margin-top:18px', text: 'Acertar as perguntas do diagnóstico não valida o módulo. Onde você já tem a base, vá direto ao quiz. Onde apareceu lacuna, leia as aulas.' }),
    el('div', { class: 'acoes' },
      primeiro ? botao(`Começar pelo módulo ${numero(primeiro)}`, primeiro.id) : botao('Ir para os quizzes', 'm01-quiz'),
      el('button', { type: 'button', class: 'botao contorno', text: 'Refazer o diagnóstico', onclick: () => { limparTentativa('diag'); refazendoDiag = true; mostrar(); } })),
  ];
}

async function verDiagnostico() {
  const d = store.estado.diag;
  if (d && !refazendoDiag) {
    return pagina('', el('h1', { class: 'titulo-pagina', text: 'Seu mapa de lacunas' }), ...mapaDoDiagnostico(d));
  }
  const todos = await Promise.all(curso.modulos.map(quizDoModulo));
  const perguntas = [];
  curso.modulos.forEach((m, i) => {
    for (const q of todos[i].quiz.filter(x => x.diag)) perguntas.push({ ...q, modulo: m.id });
  });
  const area = el('div');
  const no = pagina('',
    el('h1', { class: 'titulo-pagina', text: 'Diagnóstico' }),
    el('p', { class: 'apoio', text: `São ${perguntas.length} perguntas, duas por módulo, em ordem misturada. Não vale nota. Se não souber, marque "Não sei": chutar esconde justamente o que você quer descobrir.` }),
    area);
  montarQuestionario(area, {
    id: 'diag', perguntas, modo: 'diag',
    aoConcluir: r => {
      const modulos = {};
      for (const m of curso.modulos) modulos[m.id] = r.porModulo[m.id] || { acertos: 0, total: 0 };
      store.registrarDiag(modulos);
      limparTentativa('diag');
      refazendoDiag = false;
      mostrar();
    },
    painel: () => el('div'),
  });
  return no;
}

// ---------- Prova final ----------
function requisitos(comProva = false) {
  const itens = curso.modulos.map(m => {
    const q = store.quiz(m.id);
    return el('li', { class: validado(m) ? 'feito' : '' },
      el('span', { class: 'tic', 'aria-hidden': 'true' }),
      el('a', { href: `#${m.id}-quiz`, text: `Módulo ${numero(m)}, ${m.titulo}` }),
      el('span', { class: 'quanto', text: validado(m) ? `Validado, ${q.melhor}/${q.total}` : q ? `Quiz ${q.melhor}/${q.total}` : 'Falta o quiz' }));
  });
  if (comProva) {
    const pr = store.estado.prova;
    itens.push(el('li', { class: provaOk() ? 'feito' : '' },
      el('span', { class: 'tic', 'aria-hidden': 'true' }),
      el('a', { href: '#prova', text: 'Prova final' }),
      el('span', { class: 'quanto', text: pr ? `Melhor nota ${pr.melhor}/${pr.total}` : 'Ainda não feita' })));
  }
  return el('ul', { class: 'requisitos' }, itens);
}

async function verProva() {
  const faltam = curso.modulos.length - validados();
  if (faltam > 0) {
    return pagina('',
      el('h1', { class: 'titulo-pagina', text: 'Prova final' }),
      el('p', { class: 'apoio', text: `A prova libera quando os ${curso.modulos.length} módulos estiverem validados. ${faltam === 1 ? 'Falta 1 módulo' : `Faltam ${faltam} módulos`}.` }),
      requisitos(),
      botao('Continuar de onde parei', proximoPasso().hash));
  }
  const todos = await Promise.all(curso.modulos.map(quizDoModulo));
  const perguntas = [];
  curso.modulos.forEach((m, i) => { for (const q of todos[i].prova || []) perguntas.push({ ...q, modulo: m.id }); });
  const minimo = minimoDe(perguntas.length);
  const area = el('div');
  const pr = store.estado.prova;
  const no = pagina('',
    el('h1', { class: 'titulo-pagina', text: 'Prova final' }),
    el('p', { class: 'apoio', text: `São ${perguntas.length} perguntas sobre os ${curso.modulos.length} módulos. A correção sai no fim. Para ser aprovado, acerte pelo menos ${minimo} (70%). Pode consultar as aulas e refazer quantas vezes quiser.` }),
    pr ? el('p', { class: 'meta', text: `Sua melhor nota até agora: ${pr.melhor} de ${pr.total}.` }) : null,
    area);
  montarQuestionario(area, {
    id: 'prova', perguntas, modo: 'prova', minimo: curso.nota_minima,
    aoConcluir: r => store.registrarProva(r.acertos, r.total),
    painel: r => {
      const rever = curso.modulos.filter(m => { const x = r.porModulo[m.id]; return x && x.acertos < x.total; });
      return el('section', { class: 'resultado ' + (r.passou ? 'passou' : 'nao-passou') },
        el('h2', { text: r.passou ? 'Aprovado na prova final' : `${r.acertos} de ${r.total}` }),
        el('p', { text: r.passou
          ? `Você acertou ${r.acertos} de ${r.total} (${Math.round(100 * r.acertos / r.total)}%). As respostas comentadas estão acima.`
          : `A nota mínima é ${r.minimo} de ${r.total}. As respostas comentadas estão acima.` }),
        rever.length ? el('p', { text: 'Módulos com erro nesta tentativa: ' + rever.map(m => numero(m)).join(', ') + '.' }) : null,
        el('div', { class: 'acoes' },
          r.passou ? botao('Ver o meu certificado', 'certificado') : el('button', { type: 'button', class: 'botao', text: 'Tentar de novo', onclick: r.refazer }),
          r.passou ? el('button', { type: 'button', class: 'botao contorno', text: 'Refazer a prova', onclick: r.refazer }) : botao('Voltar à trilha', 'inicio', 'contorno')));
    },
  });
  return no;
}

// ---------- Certificado ----------
async function verCertificado() {
  if (!provaOk()) {
    return pagina('',
      el('h1', { class: 'titulo-pagina', text: 'Certificado' }),
      el('p', { class: 'apoio', text: `O certificado sai quando os ${curso.modulos.length} módulos estiverem validados e você for aprovado na prova final.` }),
      requisitos(true),
      botao('Continuar de onde parei', proximoPasso().hash));
  }
  const area = el('div');
  const no = pagina('larga',
    el('h1', { class: 'titulo-pagina', text: 'Seu certificado' }),
    el('p', { class: 'apoio', text: 'Escreva o nome como ele deve aparecer. O certificado é um desenho técnico: a lista de peças mostra a sua nota em cada módulo.' }),
    area);
  const pr = store.estado.prova;
  montarCertificado(area, {
    curso: curso.titulo,
    nome: store.estado.perfil?.nome || '',
    aoMudarNome: nome => store.registrarNome(nome),
    data: pr.ts,
    horas: cargaHoras(),
    prova: pr,
    modulos: curso.modulos.map(m => ({ n: numero(m), titulo: m.titulo, nota: store.quiz(m.id) })),
  });
  return no;
}

// ---------- Glossário ----------
async function verGlossario() {
  const termos = (await pegar('conteudo/glossario.json', 'json')).slice()
    .sort((a, b) => semAcento(a.termo).localeCompare(semAcento(b.termo)));
  const busca = el('input', { id: 'gloss-busca', class: 'campo gloss-busca', type: 'search', placeholder: 'Buscar um termo', autocomplete: 'off' });
  const conta = el('p', { class: 'gloss-conta', 'aria-live': 'polite' });
  const lista = el('dl', { class: 'gloss' });
  const linhas = termos.map(t => {
    const no = el('div', null,
      el('dt', null, t.termo, t.en && semAcento(t.en) !== semAcento(t.termo) ? el('span', { text: t.en }) : null),
      el('dd', null, t.def, t.aula ? [' ', el('a', { href: '#' + t.aula, text: 'Ver na aula' })] : null));
    return { no, chave: semAcento(`${t.termo} ${t.en || ''} ${t.def}`) };
  });
  lista.append(...linhas.map(l => l.no));
  const filtrar = () => {
    const q = semAcento(busca.value.trim());
    let n = 0;
    for (const l of linhas) { const ok = !q || l.chave.includes(q); l.no.hidden = !ok; if (ok) n++; }
    conta.textContent = q ? `${plural(n, 'termo encontrado', 'termos encontrados')}` : `${plural(linhas.length, 'termo', 'termos')}`;
  };
  busca.addEventListener('input', filtrar);
  filtrar();
  return pagina('',
    el('h1', { class: 'titulo-pagina', text: 'Glossário' }),
    el('p', { class: 'apoio', text: 'O vocabulário do curso, com o termo em inglês que você vai encontrar na documentação.' }),
    el('label', { class: 'so-leitor', for: 'gloss-busca', text: 'Buscar um termo' }), busca, conta, lista);
}

// ---------- Parte 2: guias ----------
function verGuias() {
  return pagina('',
    el('h1', { class: 'titulo-pagina', text: 'Guia das suas ferramentas' }),
    el('p', { class: 'apoio', text: 'Um guia para cada ferramenta que você usa e um roteiro para combinar as quatro. Eles se apoiam nos fundamentos dos módulos, mas podem ser lidos a qualquer hora.' }),
    el('ul', { class: 'guias' }, curso.guias.map(g => el('li', null,
      el('a', { href: '#' + g.id }, el('strong', { text: g.titulo }), el('span', { text: g.resumo }))))));
}

async function verGuia(g) {
  await garantirMarked();
  const md = await pegar(g.arquivo);
  const i = curso.guias.indexOf(g);
  return pagina('',
    el('a', { class: 'migalha', href: '#guia', text: 'Guia das suas ferramentas' }),
    el('h1', { class: 'titulo-pagina', text: g.titulo }),
    renderizar(md),
    el('div', { class: 'aula-pe' },
      i > 0 ? botao(curso.guias[i - 1].titulo, curso.guias[i - 1].id, 'contorno') : botao('Todos os guias', 'guia', 'contorno'),
      i < curso.guias.length - 1 ? botao(`Próximo: ${curso.guias[i + 1].titulo}`, curso.guias[i + 1].id) : botao('Voltar ao início', 'inicio')));
}

// ---------- Caderno ----------
function verCaderno() {
  const area = el('div', { class: 'caderno' });
  const no = pagina('',
    el('h1', { class: 'titulo-pagina', text: 'Meu caderno' }),
    el('p', { class: 'apoio', text: 'Uma anotação por módulo, com as suas palavras: o que aprendi, o que me surpreendeu, o que ainda não entendi. Fica salva junto com o seu progresso.' }),
    area);
  montarCaderno(area, { curso, store, foco: focoCaderno });
  focoCaderno = null;
  return no;
}

// ---------- Laboratórios ----------
function verLaboratorios() {
  return pagina('',
    el('h1', { class: 'titulo-pagina', text: 'Laboratórios' }),
    el('p', { class: 'apoio', text: 'Todos os painéis interativos do curso em um só lugar, para voltar e mexer quando quiser.' }),
    el('ul', { class: 'guias' }, Object.entries(LABS).map(([nome, l]) => {
      const m = moduloPorId(l.aula.slice(0, 3));
      return el('li', null, el('a', { href: '#lab-' + nome },
        el('strong', { text: l.titulo }),
        el('span', { text: `${l.resumo} Módulo ${numero(m)}.` })));
    })));
}

function verLab(nome) {
  const l = LABS[nome];
  const alvo = el('div');
  const no = pagina('',
    el('a', { class: 'migalha', href: '#laboratorios', text: 'Laboratórios' }),
    el('h1', { class: 'titulo-pagina', text: l.titulo }),
    el('p', { class: 'apoio', text: l.resumo }),
    el('div', { class: 'texto' }, alvo),
    el('div', { class: 'aula-pe' },
      botao('Todos os laboratórios', 'laboratorios', 'contorno'),
      botao('Ver a aula deste laboratório', l.aula)));
  montarLab(alvo, nome, '', {});
  return no;
}

// ---------- Trilha lateral e topo ----------
function itemTrilha(destino, n, texto, estado, classeEstado = '') {
  return el('a', { class: 'trilha-item', href: '#' + destino, 'aria-current': rotaHash() === destino ? 'page' : null },
    el('span', { class: 'trilha-n', text: n }), el('span', { text: texto }),
    estado ? el('span', { class: 'trilha-estado ' + classeEstado, text: estado }) : el('span'));
}

const rotaHash = () => location.hash.slice(1) || 'inicio';

function desenharTrilha() {
  const atual = rotaHash();
  const modAtual = rota.mod || null;
  const grupo = (rotulo, ...itens) => el('div', { class: 'trilha-grupo' },
    rotulo ? el('p', { class: 'trilha-rotulo', text: rotulo }) : null,
    el('ul', { class: 'trilha-lista' }, itens.map(i => el('li', null, i))));

  const modulos = curso.modulos.map(m => {
    const ok = validado(m);
    const partes = [itemTrilha(m.id, doisDigitos(numero(m)), m.titulo, ok ? 'Validado' : feitas(m) ? `${feitas(m)}/${m.aulas.length}` : '', ok ? 'feito' : '')];
    if (m.id === modAtual) {
      const marca = (feita, quiz) => el('span', { class: 'tic' + (quiz ? ' quiz' : '') + (feita ? ' feita' : ''), 'aria-hidden': 'true' });
      partes.push(el('ul', { class: 'trilha-aulas' },
        m.aulas.map(a => el('li', null, el('a', { href: '#' + a.id, 'aria-current': atual === a.id ? 'page' : null }, marca(ok || store.aulaFeita(a.id)), a.titulo))),
        el('li', null, el('a', { href: `#${m.id}-pratica`, 'aria-current': atual === `${m.id}-pratica` ? 'page' : null }, marca(false), 'Mão na massa')),
        el('li', null, el('a', { href: `#${m.id}-quiz`, 'aria-current': atual === `${m.id}-quiz` ? 'page' : null }, marca(ok, true), 'Quiz'))));
    }
    return partes;
  });

  trilha.replaceChildren(
    grupo('', itemTrilha('inicio', '', 'Início'), itemTrilha('diagnostico', '', 'Diagnóstico', store.estado.diag ? 'Feito' : '', 'feito')),
    grupo('Parte 1: fundamentos', ...modulos),
    grupo('', itemTrilha('prova', '', 'Prova final', provaOk() ? 'Aprovado' : '', 'feito'), itemTrilha('certificado', '', 'Certificado', provaOk() ? 'Liberado' : '', 'feito')),
    grupo('Parte 2: suas ferramentas', ...curso.guias.map(g => itemTrilha(g.id, '', g.titulo))),
    grupo('Consulta', itemTrilha('caderno', '', 'Meu caderno'), itemTrilha('laboratorios', '', 'Laboratórios'), itemTrilha('glossario', '', 'Glossário')));
}

function atualizarTopo() {
  const p = progresso();
  $('#topo-pct').textContent = `${p.pct}%`;
  $('#topo-barra-i').style.width = `${p.pct}%`;
  $('#topo-progresso').title = `${p.ok} de ${p.tot} aulas concluídas ou validadas`;
  const s = $('#topo-sinc');
  const texto = store.sinc === 'erro' ? 'Progresso salvo só neste aparelho'
    : store.sinc === 'lento' ? 'Conferindo o progresso salvo…' : '';
  s.textContent = texto;
  s.dataset.estado = store.sinc;
  s.hidden = !texto;
}

// ---------- Roteador ----------
function interpretar(h) {
  let m;
  if (!h || h === 'inicio') return { tipo: 'inicio' };
  if (['diagnostico', 'prova', 'certificado', 'glossario', 'guia', 'laboratorios', 'caderno'].includes(h)) return { tipo: h };
  if (h.startsWith('lab-') && LABS[h.slice(4)]) return { tipo: 'lab', lab: h.slice(4) };
  if ((m = /^(m\d\d)$/.exec(h)) && moduloPorId(m[1])) return { tipo: 'modulo', mod: m[1] };
  if ((m = /^(m\d\d)-a\d+$/.exec(h)) && moduloPorId(m[1])) return { tipo: 'aula', mod: m[1], aula: h };
  if ((m = /^(m\d\d)-(pratica|quiz)$/.exec(h)) && moduloPorId(m[1])) return { tipo: m[2], mod: m[1] };
  const g = curso.guias.find(x => x.id === h);
  if (g) return { tipo: 'guia-pagina', guia: g };
  return { tipo: 'inicio' };
}

function montar(r) {
  const m = r.mod ? moduloPorId(r.mod) : null;
  switch (r.tipo) {
    case 'modulo': return verModulo(m);
    case 'aula': return verAula(m, r.aula);
    case 'pratica': return verPratica(m);
    case 'quiz': return verQuiz(m);
    case 'diagnostico': return verDiagnostico();
    case 'prova': return verProva();
    case 'certificado': return verCertificado();
    case 'glossario': return verGlossario();
    case 'guia': return verGuias();
    case 'guia-pagina': return verGuia(r.guia);
    case 'laboratorios': return verLaboratorios();
    case 'caderno': return verCaderno();
    case 'lab': return verLab(r.lab);
    default: return verInicio();
  }
}

async function mostrar(opcoes = {}) {
  const minhaVez = ++vez;
  const r = interpretar(location.hash.slice(1));
  fecharMenu();
  pararLeitura();
  let no;
  try {
    no = await montar(r);
  } catch (e) {
    console.error(e);
    no = falha('Um arquivo do curso não carregou. Confira a conexão e recarregue a página.');
  }
  if (minhaVez !== vez) return;
  rota = r;
  principal.replaceChildren(no);
  desenharTrilha();
  atualizarTopo();
  if (!opcoes.silencioso) {
    window.scrollTo(0, 0);
    // Dentro do visualizador, focar sem um gesto da pessoa é recusado: só foca depois do primeiro toque ou tecla.
    if (navigator.userActivation ? navigator.userActivation.hasBeenActive : true) principal.focus({ preventScroll: true });
  }
  store.lembrar(rotaHash());
}

// ---------- Menu no celular ----------
const botaoMenu = $('#botao-menu');
function fecharMenu() {
  document.body.classList.remove('menu-aberto');
  botaoMenu.setAttribute('aria-expanded', 'false');
  botaoMenu.setAttribute('aria-label', 'Abrir a trilha do curso');
}
botaoMenu.addEventListener('click', () => {
  const abrir = !document.body.classList.contains('menu-aberto');
  document.body.classList.toggle('menu-aberto', abrir);
  botaoMenu.setAttribute('aria-expanded', String(abrir));
  botaoMenu.setAttribute('aria-label', abrir ? 'Fechar a trilha do curso' : 'Abrir a trilha do curso');
});
trilha.addEventListener('click', e => { if (e.target.closest('a')) fecharMenu(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharMenu(); });

// ---------- Partida ----------
async function iniciar(guardado) {
  importarTentativas(guardado?.tentativas);
  store.iniciar();
  garantirMarked();
  try {
    curso = await pegar('conteudo/curso.json', 'json');
  } catch (e) {
    console.error(e);
    principal.replaceChildren(falha('O curso não carregou. Confira a conexão e recarregue a página.'));
    return;
  }
  store.ouvir(() => {
    desenharTrilha();
    atualizarTopo();
    // Telas sem campos podem ser redesenhadas quando o progresso muda (por exemplo, vindo de outro aparelho).
    if (['inicio', 'modulo'].includes(rota.tipo) && !document.body.classList.contains('menu-aberto')) {
      mostrar({ silencioso: true });
    }
  });
  window.addEventListener('hashchange', () => mostrar());
  await mostrar();
}

const quente = window.claude?.hot;
quente?.snapshot?.(() => ({ tentativas: exportarTentativas() }));
if (quente?.ready) quente.ready(d => iniciar(d || {}));
else iniciar(quente?.data ?? {});
