> [!cuidado] Retrato de 21 de dezembro de 2026
> Este guia vem das páginas de ajuda do Google e da imprensa, lidas nessa data por meio de resultados de busca. O Gemini troca nomes de modelos e de recursos em questão de semanas, e muita coisa depende do país, do idioma e do tipo de conta. Confira na sua tela.

### Em uma olhada

Gemini é o aplicativo e a família de modelos do Google. A grande vantagem dele é o endereço: ele mora dentro do ecossistema que você talvez já use, com Gmail, Drive, Agenda, Android e Chrome.

Rende mais em três situações. Quando a resposta depende das suas coisas no Google. Quando você quer estudar um conjunto de fontes suas, no Gemini Notebook, que é o novo nome do NotebookLM. E em imagem, vídeo e voz.

### Planos e limites

| Plano | Preço por mês | Janela de contexto no aplicativo |
|---|---|---|
| Free | grátis | 32 mil tokens |
| AI Plus | US$ 4,99 | 128 mil tokens |
| AI Pro | US$ 19,99 | 1 milhão de tokens |
| AI Ultra | US$ 99,99 ou 199,99 | 1 milhão de tokens |

Repare na terceira coluna. O modelo é o mesmo, e o aplicativo entrega uma janela diferente em cada plano. É o módulo 1 na prática: o que você recebe depende do produto em volta do modelo.

Os limites são medidos em poder de cálculo, e não em número de mensagens: uma cota que renova a cada cinco horas, debaixo de um teto semanal. Imagem, vídeo e pesquisa profunda gastam mais. Quando a cota acaba, a conversa continua em um modelo menor.

### Modelos e raciocínio

O seletor de dezembro de 2026 mostra:

- **Auto**: escolhe o modelo e o nível de raciocínio. É a única opção do plano gratuito.
- **Helium**: rápido, a partir do Plus.
- **Neon**: equilibrado, a partir do Pro.
- **Carbon**: o mais capaz, para código e tarefas longas, no Ultra.

Ao lado fica o nível de raciocínio: baixo, médio ou alto.

> [!cuidado]
> Quando você escolhe um modelo à mão, o nível de raciocínio começa no baixo. Muita gente seleciona o modelo maior, recebe uma resposta rasa e conclui que ele é fraco. Suba o nível antes de julgar.

### Os recursos que mais rendem

**Skills.** Em dezembro de 2026 os Gems foram substituídos por skills: instruções reutilizáveis que você cria uma vez e chama quando precisa. Ficam na área de personalização. É a mesma ideia das skills do Claude.

**Deep Research.** No menu de ferramentas da caixa de mensagem. Ele mostra um plano de pesquisa que você pode editar antes de rodar, leva alguns minutos e pode ler o seu Gmail e o seu Drive, se você deixar.

**Canvas.** Um espaço ao lado da conversa para documentos, apresentações, código e pequenos aplicativos, com exportação para Docs e Slides.

**Gemini Notebook.** Você sobe fontes, como PDFs, páginas e anotações, e o caderno responde apenas com base nelas, mostrando de onde tirou cada trecho. É RAG pronto para usar, o assunto do módulo 8, e uma ótima ferramenta de estudo.

**Suas coisas do Google.** Com os aplicativos conectados, o Gemini consulta e-mail, agenda e arquivos. Antes de ligar tudo, leia a parte de privacidade.

**Gemini Live.** Conversa por voz, com a câmera se você quiser. Boa para explicar algo que está na sua frente.

**Imagem e vídeo.** Geração e edição de imagens dentro da conversa, com edição de objeto por objeto, e geração de vídeo nos planos pagos.

**Tarefas e agente.** O Gemini tem tarefas que rodam em segundo plano e um agente novo, lançado em dezembro de 2026 em poucos países. No Brasil, pode ainda não estar disponível.

**Chat temporário.** Ao lado do botão de nova conversa. Não é salvo, não personaliza e não treina.

### Personalização e memória

Em Configurações e ajuda há uma área chamada Contexto pessoal, que em inglês aparece como Personal Intelligence. Ela reúne a memória de conversas passadas, as instruções para o Gemini e os aplicativos conectados. Exige o histórico ligado e uma conta pessoal de adulto.

Para auditar o que ele usou, pergunte: "Você usou alguma informação de conversas anteriores nesta resposta?"

### Privacidade

Desde novembro de 2026, o histórico e o treino são controles separados. Em Configurações, Histórico, desmarque a opção de conteúdo do chat, que vem marcada para adultos, para manter o histórico sem ceder as conversas para treino.

Dois pontos pedem atenção. A revisão humana de amostras continua existindo, e conversas revisadas podem ficar guardadas por até três anos. E muitos recursos, como a memória, só funcionam com o histórico ligado. Para assunto sensível, use o chat temporário.

### Como pedir

O guia oficial do Google para os modelos atuais difere dos outros em pontos que valem ouro:

1. Seja curto e direto. Prompt elaborado demais faz esses modelos analisarem em excesso.
2. A resposta padrão é enxuta. Se quer mais texto ou um tom de conversa, peça.
3. Com material longo, coloque o material primeiro e a pergunta no fim, começando por "Com base nas informações acima".
4. Use tags XML ou títulos em Markdown para separar as partes, e um estilo só por prompt.
5. Não escreva o roteiro do raciocínio. Suba o nível de raciocínio.
6. Temperatura e parâmetros parecidos são ignorados nos modelos atuais.
7. Inclua exemplos, divida pedidos com várias ações e, com arquivos, anexe antes de dar a instrução.

### Para quem constrói

O **Google AI Studio** é o lugar para testar prompts e modelos no navegador, com um nível gratuito para parte deles. A API recomendada se chama Interactions API. Entre as ferramentas embutidas estão busca no Google, mapas, execução de código, leitura de páginas e uso do computador. Para código com agente, a ferramenta atual do Google é o Antigravity. O Gemini CLI foi encerrado para o público em junho de 2026.

### Erros comuns

- Escolher o modelo maior e esquecer o nível de raciocínio no baixo.
- Estourar a cota sem perceber e continuar no modelo menor.
- Procurar um recurso que existe só em outro país ou outro tipo de conta.
- Desligar o histórico e estranhar que a memória parou.
- Ligar Gmail e Drive sem ter olhado a configuração de treino.

### Sete dias de prática

1. Ajuste histórico e treino e leia a área de Contexto pessoal.
2. Crie um caderno no Gemini Notebook com as fontes de um módulo deste curso e faça dez perguntas.
3. Rode um Deep Research e edite o plano antes de começar.
4. Crie uma skill para uma tarefa que você repete.
5. Faça uma pergunta que cruze agenda e e-mail e confira a resposta com os originais.
6. Use o Live com a câmera para pedir ajuda com algo físico.
7. No AI Studio, rode um prompt do curso em dois níveis de raciocínio e compare tokens e tempo.

### Fontes

Páginas vistas em 21 de dezembro de 2026, por meio de resultados de busca:

- https://gemini.google/subscriptions/
- https://support.google.com/gemini/answer/16275805
- https://support.google.com/gemini/answer/18648722
- https://support.google.com/gemini/answer/18560919
- https://support.google.com/gemini/answer/13594961
- https://blog.google/innovation-and-ai/products/gemini-app/updated-controls/
- https://aistudio.google.com/docs/prompting-strategies
