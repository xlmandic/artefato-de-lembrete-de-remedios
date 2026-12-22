// Confere os arquivos de conteúdo do curso. Não faz parte da página publicada.
// Uso: node ferramentas/validar.mjs            confere todos os módulos
//      node ferramentas/validar.mjs m03 m04    confere só esses
//      node ferramentas/validar.mjs --minutos  recalcula o tempo de cada aula em curso.json
//      node ferramentas/validar.mjs --glossario junta conteudo/_gloss/*.json em conteudo/glossario.json

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ler = p => fs.readFileSync(path.join(raiz, p), 'utf8');
const existe = p => fs.existsSync(path.join(raiz, p));
const args = process.argv.slice(2);
const so = args.filter(a => /^m\d\d$/.test(a));
const curso = JSON.parse(ler('conteudo/curso.json'));

const labs = new Set([...ler('js/labs/index.js').matchAll(/'([a-z0-9-]+)':\s*\(\)\s*=>\s*import/g)].map(m => m[1]));
const figs = new Set(fs.readdirSync(path.join(raiz, 'figs')).filter(f => f.endsWith('.svg')).map(f => f.slice(0, -4)));
const TIPOS = ['pulou', 'pratica', 'cuidado', 'termo', 'resumo'];

function dividir(md) {
  const partes = new Map();
  const re = /^===[ \t]+(\S+)[ \t]*$/gm;
  let m, id = null, inicio = 0;
  while ((m = re.exec(md))) {
    if (id) partes.set(id, md.slice(inicio, m.index).trim());
    id = m[1];
    inicio = re.lastIndex;
  }
  if (id) partes.set(id, md.slice(inicio).trim());
  return partes;
}

const palavras = t => t.replace(/```[\s\S]*?```/g, ' ').replace(/\{\{.*?\}\}/g, ' ').replace(/[#>*_`|\-\[\]()!]/g, ' ').split(/\s+/).filter(Boolean).length;

let erros = 0, avisos = 0;
const erro = (onde, msg) => { erros++; console.log(`  ERRO  ${onde}: ${msg}`); };
const aviso = (onde, msg) => { avisos++; console.log(`  aviso ${onde}: ${msg}`); };
const contagem = {};

for (const m of curso.modulos) {
  if (so.length && !so.includes(m.id)) continue;
  console.log(`\n${m.id}  ${m.titulo}`);
  const ids = new Set(m.aulas.map(a => a.id));

  // ---- Aulas ----
  const arq = `conteudo/${m.id}.md`;
  if (!existe(arq)) { erro(arq, 'arquivo não existe'); } else {
    const partes = dividir(ler(arq));
    for (const id of partes.keys()) if (!ids.has(id) && id !== `${m.id}-pratica`) erro(arq, `parte desconhecida: ${id}`);
    if (!partes.get(`${m.id}-pratica`)) erro(arq, `falta a parte ${m.id}-pratica`);
    for (const a of m.aulas) {
      const t = partes.get(a.id);
      if (!t) { erro(a.id, 'aula sem texto'); continue; }
      const n = palavras(t);
      contagem[a.id] = { n, lab: /\{\{lab:/.test(t) };
      if (n < 330) aviso(a.id, `curta (${n} palavras)`);
      if (n > 850) aviso(a.id, `longa (${n} palavras)`);
      if (!/^> \[!resumo\]/m.test(t)) erro(a.id, 'falta a nota [!resumo] no fim');
      if (/^#{1,2} /m.test(t.replace(/```[\s\S]*?```/g, ''))) erro(a.id, 'use ### para subtítulos (o título da aula vem do curso.json)');
      for (const x of t.matchAll(/^> \[!(\w+)\]/gm)) if (!TIPOS.includes(x[1])) erro(a.id, `nota desconhecida: [!${x[1]}]`);
      for (const x of t.matchAll(/\{\{lab:([a-z0-9-]+)/g)) if (!labs.has(x[1])) erro(a.id, `laboratório desconhecido: ${x[1]}`);
      for (const x of t.matchAll(/\{\{fig:([a-z0-9-]+)/g)) if (!figs.has(x[1])) aviso(a.id, `figura ainda não desenhada: ${x[1]}`);
      for (const x of t.matchAll(/\{\{(?!lab:|fig:)[^}]*\}\}/g)) erro(a.id, `marcador inválido: ${x[0]}`);
      if (/\{\{(lab|fig):[^}]*\}\}[^\n]/.test(t) || /[^\n]\{\{(lab|fig):/.test(t)) erro(a.id, 'o marcador {{lab:}} ou {{fig:}} precisa ficar sozinho na linha');
      const travessoes = (t.match(/ — /g) || []).length;
      if (travessoes > 1) aviso(a.id, `${travessoes} travessões no meio de frase`);
      if (/\p{Extended_Pictographic}/u.test(t)) aviso(a.id, 'contém emoji');
      if ((t.match(/```/g) || []).length % 2) erro(a.id, 'bloco de código não fechado');
    }
  }

  // ---- Quiz ----
  const arqQ = `conteudo/${m.id}.quiz.json`;
  if (!existe(arqQ)) { erro(arqQ, 'arquivo não existe'); } else {
    let q;
    try { q = JSON.parse(ler(arqQ)); } catch (e) { erro(arqQ, 'JSON inválido: ' + e.message); q = null; }
    if (q) {
      if (!Array.isArray(q.quiz) || q.quiz.length !== 6) erro(arqQ, `quiz deve ter 6 perguntas (tem ${q.quiz?.length})`);
      if (!Array.isArray(q.prova) || q.prova.length !== 3) erro(arqQ, `prova deve ter 3 perguntas (tem ${q.prova?.length})`);
      const vistos = new Set();
      const conferir = (p, prefixo, i) => {
        const id = `${m.id}-${prefixo}${i + 1}`;
        if (p.id !== id) erro(arqQ, `id esperado ${id}, veio ${p.id}`);
        if (vistos.has(p.id)) erro(arqQ, `id repetido ${p.id}`);
        vistos.add(p.id);
        if (!p.pergunta?.trim()) erro(id, 'sem pergunta');
        if (!Array.isArray(p.opcoes) || p.opcoes.length !== 4) erro(id, 'precisa de 4 opções');
        if (!Number.isInteger(p.correta) || p.correta < 0 || p.correta >= (p.opcoes?.length || 0)) erro(id, 'índice "correta" fora das opções');
        if (!p.explicacao?.trim()) erro(id, 'sem explicação');
        if (!ids.has(p.aula)) erro(id, `aula inexistente neste módulo: ${p.aula}`);
        if (new Set(p.opcoes).size !== p.opcoes?.length) erro(id, 'opções repetidas');
        if (/todas as (anteriores|alternativas)|nenhuma das/i.test((p.opcoes || []).join(' '))) aviso(id, 'evite "todas as anteriores"');
      };
      (q.quiz || []).forEach((p, i) => conferir(p, 'q', i));
      (q.prova || []).forEach((p, i) => conferir(p, 'p', i));
      const diag = (q.quiz || []).filter(p => p.diag).length;
      if (diag !== 2) erro(arqQ, `o quiz precisa de exatamente 2 perguntas com "diag": true (tem ${diag})`);
      const certas = [...(q.quiz || []), ...(q.prova || [])].map(p => p.correta);
      if (new Set(certas).size < 3) aviso(arqQ, `varie a posição da resposta certa (${certas.join(',')})`);
    }
  }

  // ---- Glossário do módulo ----
  const arqG = `conteudo/_gloss/${m.id}.json`;
  if (!existe(arqG)) { aviso(arqG, 'sem glossário do módulo'); } else {
    try {
      const g = JSON.parse(ler(arqG));
      if (!Array.isArray(g)) erro(arqG, 'deve ser uma lista');
      for (const t of g) {
        if (!t.termo?.trim() || !t.def?.trim()) erro(arqG, `termo sem nome ou definição: ${JSON.stringify(t).slice(0, 60)}`);
        if (t.aula && !ids.has(t.aula)) erro(arqG, `aula inexistente: ${t.aula} (${t.termo})`);
      }
    } catch (e) { erro(arqG, 'JSON inválido: ' + e.message); }
  }
}

if (Object.keys(contagem).length) {
  const ns = Object.values(contagem).map(c => c.n);
  console.log(`\nAulas conferidas: ${ns.length}. Palavras: total ${ns.reduce((a, b) => a + b, 0)}, média ${Math.round(ns.reduce((a, b) => a + b, 0) / ns.length)}, menor ${Math.min(...ns)}, maior ${Math.max(...ns)}.`);
}

if (args.includes('--minutos')) {
  for (const m of curso.modulos) for (const a of m.aulas) {
    const c = contagem[a.id];
    if (c) a.min = Math.max(3, Math.round(c.n / 120) + (c.lab ? 3 : 0));
  }
  fs.writeFileSync(path.join(raiz, 'conteudo/curso.json'), JSON.stringify(curso, null, 2) + '\n');
  console.log('Tempos das aulas atualizados em conteudo/curso.json.');
}

if (args.includes('--glossario')) {
  const todos = [];
  const nomes = new Map();
  for (const m of curso.modulos) {
    const p = `conteudo/_gloss/${m.id}.json`;
    if (!existe(p)) continue;
    for (const t of JSON.parse(ler(p))) {
      const chave = t.termo.toLowerCase();
      if (nomes.has(chave)) { console.log(`  termo repetido, mantido o primeiro: ${t.termo} (${nomes.get(chave)} e ${m.id})`); continue; }
      nomes.set(chave, m.id);
      todos.push(t);
    }
  }
  fs.writeFileSync(path.join(raiz, 'conteudo/glossario.json'), '[\n' + todos.map(t => '  ' + JSON.stringify(t)).join(',\n') + '\n]\n');
  console.log(`Glossário: ${todos.length} termos em conteudo/glossario.json.`);
}

console.log(`\n${erros} erro(s), ${avisos} aviso(s).`);
process.exit(erros ? 1 : 0);
