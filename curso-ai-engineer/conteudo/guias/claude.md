> [!cuidado] Retrato de 21 de dezembro de 2026
> Este guia descreve o Claude como ele estava nas páginas oficiais da Anthropic nessa data. Planos, nomes de menus e modelos mudam em semanas. As ideias de uso duram mais que os nomes: quando um nome não bater com o que você vê na tela, procure pela função.

### Em uma olhada

Claude é a família de modelos da Anthropic e também o aplicativo que você usa no navegador, no computador e no celular. Em volta dele há o Claude Code, que é o agente de código, e a plataforma de API para quem constrói.

Ele rende mais em trabalho longo com texto e código: escrever e revisar documentos, analisar arquivos, programar com um agente e montar páginas e aplicativos como artefatos. Você já usa boa parte disso. O objetivo aqui é usar com intenção.

### Planos e limites

| Plano | Preço por mês | O que muda |
|---|---|---|
| Free | grátis | Sonnet e Haiku, até 5 projetos, memória, conectores, skills e artefatos |
| Pro | US$ 20 | Opus, Claude Code, Research, projetos sem limite, tarefas agendadas, Claude no Chrome |
| Max | US$ 100 | 5 vezes o uso do Pro e o Fable incluído até metade do limite semanal |
| Ultra | US$ 200 | 10 vezes o uso semanal do Pro |

O uso tem dois limites: um por sessão de cinco horas e um por semana. Os dois são compartilhados entre o aplicativo e o Claude Code. Acompanhe em Configurações, na parte de uso.

> [!pratica]
> Três coisas gastam o limite mais rápido: o modelo maior, o esforço alto e a conversa comprida. A terceira é a que menos gente percebe. Como você viu no módulo 3, a conversa inteira é relida a cada mensagem. Assunto novo pede conversa nova.

### Modelos e esforço

O menu de modelos fica ao lado do botão de enviar. Em dezembro de 2026 ele oferece:

- **Sonnet 5.6**: rápido e capaz, bom padrão para o dia a dia.
- **Opus 5.6**: para trabalho longo de código e de conhecimento.
- **Haiku 5.5**: o mais rápido e barato, para tarefas simples.
- **Fable 5.2**, nos planos pagos: o mais capaz para trabalho técnico difícil. Consome o limite bem mais depressa.

No mesmo menu fica o **esforço**, de Low a Max. Nesses modelos o raciocínio não desliga: para uma resposta rápida, baixe o esforço. Antes de trocar de modelo porque a resposta veio rasa, experimente subir o esforço. Antes de trocar porque demorou, experimente baixar.

Com o Fable, perguntas que os filtros associam a cibersegurança ou biologia são respondidas por um modelo menos capaz, e a página oficial avisa disso. Se uma conversa técnica mudar de modelo sozinha, o motivo provável é esse.

### Os recursos que mais rendem

**Projetos.** Um projeto junta instruções, arquivos e uma memória só dele. Crie um por frente de trabalho. Nas instruções, escreva quem você é naquele assunto, qual é o objetivo e como quer as respostas. É o system prompt do módulo 5, com a sua assinatura.

**Artefatos.** Páginas e aplicativos que ficam na sua biblioteca. Podem guardar dados, perguntar ao Claude e usar conectores. Este curso é um. Para compartilhar, o menu oferece só você, pessoas convidadas ou qualquer pessoa com o link. Quando um artefato pergunta ao Claude, quem paga em uso é quem está com a página aberta.

**Skills.** Uma skill é uma pasta com um arquivo de instruções que o Claude carrega só quando o assunto aparece. Você liga as suas na página de plugins e chama com a barra `/`. A hora de criar uma é quando você repete a mesma instrução pela terceira vez.

**Conectores.** São servidores MCP, o padrão do módulo 9. Ligam o Claude a Drive, e-mail, agenda e outros sistemas. Cada ferramenta de um conector tem três níveis de permissão: sempre permitir, pedir aprovação e bloqueado. Comece em pedir aprovação para tudo que escreve, envia ou apaga.

**Research.** No menu `+` da conversa. Faz uma pesquisa em várias etapas na web e nos seus conectores e entrega um relatório com citações. Confira as fontes das afirmações que importam, como em qualquer pesquisa.

**Tarefas de várias etapas.** Desde setembro de 2026 o chat e o modo de trabalho são a mesma conversa. Você descreve uma tarefa longa e ela roda na nuvem. Embaixo da caixa de mensagem há um interruptor entre aprovação manual e automática.

**Tarefas agendadas.** Peça na conversa, por exemplo "toda segunda às 9h, resuma tal coisa", ou crie pela barra lateral.

**Claude Code.** O agente de código roda no terminal, no VS Code, no aplicativo de computador, no celular e em sessões na nuvem. Três hábitos pagam o investimento: manter um arquivo `CLAUDE.md` com as regras do projeto, pedir um plano antes de mudanças grandes e ler o diff antes de aceitar.

### Personalização e memória

Em Configurações, na área Your Claude, ficam:

- **Instructions**: instruções que valem para a conta inteira.
- **Generate memory from chats**: ligada por padrão nos planos pessoais. A memória fica em tópicos que você pode ler e editar.
- **Search and reference chats**: busca em conversas antigas, nos planos pagos.

Cada projeto tem instruções e memória próprias. Visite a memória de vez em quando e apague o que ficou velho. Memória errada piora respostas sem avisar.

### Privacidade

Pela política em vigor desde 10 de dezembro de 2026, conversas dos planos pessoais são usadas para melhorar os modelos, a menos que você desative. O interruptor fica em Configurações, Privacy, "Help improve our AI models". Conversas sinalizadas por segurança e feedback que você envia podem ser usados mesmo assim.

Para uma conversa que não deve ficar guardada nem virar memória, use o modo anônimo, no ícone de fantasma de uma conversa nova. Planos de equipe, de empresa e a API não treinam com os dados por padrão.

### Como pedir

O guia oficial de prompts para os modelos atuais repete o que você viu no módulo 5, com alguns pontos próprios:

1. Seja explícito e diga o porquê, como falaria com um colega que não conhece o contexto.
2. Dê de três a cinco exemplos, dentro de tags `<example>`.
3. Documento longo vai primeiro e a pergunta, no fim.
4. O esforço quase não muda o tamanho da resposta. Se quer curto ou longo, peça.
5. Peça a ação ("mude isto") e não a sugestão ("você poderia sugerir").
6. Escreva em tom normal. Maiúsculas e palavras como CRÍTICO atrapalham mais do que ajudam.
7. Pode instruções antigas das suas skills e projetos. O modelo obedece ao que está escrito, inclusive ao que ficou velho.

### Para quem constrói

A API principal se chama Messages API e é a que o módulo 7 usa nos exemplos. Em volta dela há saída estruturada, cache de prompt, processamento em lote, o conector de MCP e duas formas de montar agentes: o Agent SDK, que roda no seu computador ou servidor, e os Managed Agents, hospedados pela Anthropic. A API é paga por uso e separada da assinatura. Os planos Max e Ultra dão créditos de API. A documentação fica em https://platform.claude.com/docs.

### Erros comuns

- Usar o modelo maior para tudo e ficar sem limite na quarta-feira.
- Levar uma conversa por dias. Perto do limite de contexto, o Claude resume as mensagens antigas e detalhes se perdem. Use projeto e conversa nova.
- Ligar conectores com permissão total logo de saída.
- Esquecer que artefato compartilhado gasta o uso de quem abre.
- Tratar a memória como verdade. Ela é um resumo e pode estar errada.

### Sete dias de prática

1. Crie um projeto para este curso, com instruções suas, e suba o seu caderno de engenheiro.
2. Revise as instruções da conta, a memória e a configuração de privacidade.
3. Monte um artefato pequeno com dados seus, a partir de um dos modelos de planilha ou de painel.
4. Transforme em skill uma instrução que você vive repetindo.
5. Ligue um conector com permissão de pedir aprovação e faça uma pergunta que dependa dele.
6. Rode um Research sobre um tema do curso e confira três fontes.
7. No Claude Code, em um repositório seu, peça um plano para uma melhoria pequena, aprove e leia o diff.

### Fontes

Páginas oficiais consultadas em 21 de dezembro de 2026:

- https://claude.com/pricing
- https://support.claude.com/en/articles/8664678-change-the-model-effort-and-thinking-settings
- https://support.claude.com/en/articles/11647753-how-do-usage-and-length-limits-work
- https://www.anthropic.com/claude/fable
- https://support.claude.com/en/articles/11817273-use-claude-s-chat-search-and-memory-to-build-on-previous-context
- https://www.anthropic.com/legal/privacy
- https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices
- https://code.claude.com/docs/en/overview
