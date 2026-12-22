# Do zero a AI Engineer

Curso interativo de inteligência artificial, em português, feito para rodar como artefato do Claude. Tem 13 módulos com aulas curtas, laboratórios, quiz por módulo, diagnóstico inicial, prova final e certificado, mais uma segunda parte com guias do Claude, do ChatGPT, do Gemini e do Grok.

Foi escrito em dezembro de 2026. Os conceitos mudam devagar; nomes de modelos, preços e recursos de produtos mudam rápido e estão marcados com a data no texto.

## Como está organizado

| Caminho | O que é |
|---|---|
| `index.html` | A página. Carrega os estilos, a biblioteca de Markdown (marked) e `js/app.js`. |
| `css/curso.css` | Visual do curso. `css/labs-sim.css` e `css/labs-vivo.css` trazem os estilos dos laboratórios. |
| `js/app.js` | Navegação e telas (início, módulo, aula, prática, quiz, diagnóstico, prova, certificado, glossário, guias, caderno). |
| `js/store.js` | Progresso: fica no aparelho e, quando o artefato tem banco, na área privada de quem está vendo. |
| `js/md.js` | Converte o Markdown das aulas e liga notas, laboratórios e figuras. |
| `js/quiz.js` | Quiz de módulo, prova final e diagnóstico. |
| `js/certificado.js` | Certificado desenhado em canvas e baixado em PNG. |
| `js/tutor.js`, `js/ouvir.js`, `js/claude.js` | Tirar dúvida com o Claude, ouvir a aula e acesso às capacidades do artefato. |
| `js/labs/` | Um arquivo por laboratório; `index.js` é o registro. |
| `figs/` | Diagramas em SVG. |
| `conteudo/curso.json` | O currículo: módulos, aulas, tempos e guias. |
| `conteudo/mNN.md` | As aulas do módulo. Cada aula começa com uma linha `=== mNN-aK`; a prática é `=== mNN-pratica`. |
| `conteudo/mNN.quiz.json` | Seis perguntas de quiz (duas marcadas para o diagnóstico) e três de prova. |
| `conteudo/glossario.json` | Glossário, gerado a partir de `conteudo/_gloss/`. |
| `conteudo/guias/` | Os guias da Parte 2. |
| `ferramentas/validar.mjs` | Conferência dos arquivos de conteúdo. Não é publicado. |

## Editar uma aula

Abra o `conteudo/mNN.md` do módulo e mude o texto. O formato é Markdown, com três extras:

- notas: `> [!pulou]`, `> [!pratica]`, `> [!cuidado]`, `> [!termo]` e `> [!resumo]`, com a marca sozinha na primeira linha;
- laboratório: uma linha `{{lab:nome}}`;
- figura: uma linha `{{fig:nome | legenda}}`.

Depois rode a conferência:

```bash
node ferramentas/validar.mjs            # todos os módulos
node ferramentas/validar.mjs m03        # só um
node ferramentas/validar.mjs --minutos  # recalcula o tempo de leitura das aulas
node ferramentas/validar.mjs --glossario  # refaz conteudo/glossario.json
```

## Ver no computador

```bash
python3 -m http.server 8765
```

Abra `http://localhost:8765/`. Fora do Claude a página funciona, guarda o progresso só no navegador e mostra os exemplos prontos no lugar dos laboratórios ao vivo.

## Publicar como artefato

Publique a pasta inteira, menos `ferramentas/` e `conteudo/_gloss/`, e declare estas capacidades:

| Capacidade | Para quê |
|---|---|
| `db` e `user` | guardar o progresso e o caderno na área privada de cada pessoa |
| `sample` | tutor das aulas e laboratórios ao vivo |
| `downloads` | baixar o certificado |
| `tts` | ouvir a aula |
| `ui` | usar a barra do topo da própria página |

Sem as capacidades, a página abre do mesmo jeito e esconde o que depende delas.

## Limites

- Os laboratórios marcados como simulação usam dados de exemplo feitos para ensinar a ideia. O tokenizador, por exemplo, é uma aproximação.
- Os laboratórios ao vivo gastam o uso do Claude de quem está com a página aberta.
- O certificado é de curso livre, de estudo pessoal. Não é certificação oficial da Anthropic nem de instituição de ensino.
- Os guias da Parte 2 são um retrato de 21 de dezembro de 2026, montado a partir das páginas oficiais e da imprensa.
- A página foi conferida em navegador simulado, no computador e em tela de celular. As capacidades do artefato foram testadas com um simulador local, e não dentro do Claude.
