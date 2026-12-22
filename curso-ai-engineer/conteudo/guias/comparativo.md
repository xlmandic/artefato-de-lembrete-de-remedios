> [!cuidado] Retrato de 21 de dezembro de 2026
> As quatro ferramentas mudam o tempo todo, e a melhor para uma tarefa neste mês pode não ser a melhor no próximo. Trate as indicações abaixo como ponto de partida e refaça o teste de vez em quando com os seus próprios casos.

### A pergunta certa

"Qual é a melhor IA?" não tem resposta. "Qual é a melhor para esta tarefa, hoje, para mim?" tem. Três perguntas resolvem quase toda escolha:

1. **A resposta depende de informação de agora?** Então você precisa de busca, e talvez do que circula nas redes.
2. **A resposta depende das minhas coisas?** E-mail, agenda, arquivos, repositório. Vá para onde elas já estão conectadas.
3. **É um trabalho longo?** Um documento grande, um aplicativo, um código. Vá para onde você organiza projetos e consegue revisar o resultado.

### Por tarefa

| Tarefa | Comece por | Por quê | Segunda opinião |
|---|---|---|---|
| Escrever, revisar e analisar documentos longos | Claude | projetos, arquivos e bom trato com texto longo | ChatGPT |
| Construir uma página, um aplicativo ou um painel | Claude | artefatos com dados e chamadas ao modelo, e o Claude Code | ChatGPT, com o trabalho no chat e o Codex |
| Pesquisa com relatório e fontes | a que você mais usa | as quatro têm pesquisa em várias etapas | rode em duas e compare as fontes |
| Algo que está no Gmail, no Drive ou na Agenda | Gemini | mora dentro do Google | Claude ou ChatGPT com conectores |
| Estudar um conjunto de PDFs e anotações | Gemini Notebook | responde só com as suas fontes e mostra o trecho | um projeto no Claude |
| O que estão dizendo sobre um assunto agora | Grok | lê o X em tempo real | uma busca na web em outra, para conferir |
| Imagem | ChatGPT, Gemini ou Grok | as três geram e editam imagens na conversa | compare o mesmo pedido |
| Vídeo curto | Gemini ou Grok | recurso dos planos pagos | |
| Conversa por voz | a que soar melhor para você | é questão de gosto e de idioma | |
| Rotina automática (resumo diário, lembrete) | onde estão os dados da rotina | as quatro agendam tarefas | |
| Conferir uma resposta importante | outra ferramenta | modelos diferentes erram em lugares diferentes | |

Uma observação honesta sobre a primeira coluna: este guia foi escrito pelo Claude, e é natural desconfiar de um guia que indica o próprio autor. Faça o teste você mesmo. Pegue três tarefas reais suas, rode nas quatro ferramentas com o mesmo pedido e veja quem entrega melhor. É um eval, o assunto do módulo 10, e leva meia hora.

Até onde este guia apurou, o Claude não gera fotos nem vídeos. Ele desenha por código, em SVG e em páginas, o que serve para diagramas e interfaces e não serve para uma ilustração realista.

### O método da segunda opinião

Para qualquer coisa que importa, como uma decisão de dinheiro, de saúde ou de contrato, use duas ferramentas.

1. Faça a pergunta à primeira.
2. Leve a resposta à segunda com este pedido:

```prompt
Outra IA respondeu o texto abaixo à pergunta "[sua pergunta]". Aponte erros de fato, pontos fracos do raciocínio e o que ficou de fora. Seja direto. Se a resposta estiver certa, diga só isso.

[resposta colada]
```

3. Onde as duas discordarem, vá à fonte primária.

Concordância entre modelos aumenta a confiança e não prova nada. Eles foram treinados em dados parecidos e podem errar juntos.

### Uma casa e três visitas

Espalhar a vida por quatro aplicativos dá trabalho: quatro memórias, quatro conjuntos de instruções, quatro históricos. Funciona melhor escolher uma ferramenta como casa, onde ficam os seus projetos, as suas instruções e os seus arquivos, e usar as outras três como especialistas de visita.

A casa deve ser aquela em que você mais constrói. As visitas entram quando a tarefa pede o que só elas têm: o Google, o X, uma segunda opinião.

### O que já dá para levar de uma para outra

Hoje as quatro têm **skills**: instruções reutilizáveis guardadas em arquivo, em formato parecido. Isso facilita a vida de quem usa mais de uma.

- Guarde as suas instruções e skills em arquivos de texto seus, fora de qualquer aplicativo.
- Escreva-as do jeito do módulo 5: objetivo, contexto, formato e exemplos. Texto bom funciona nas quatro.
- Ao levar um prompt de uma ferramenta para outra, teste e ajuste. Todos os fornecedores avisam que um prompt afinado para um modelo precisa de retoque em outro.

### Onde desligar o treino com as suas conversas

| Ferramenta | Caminho | Conversa que não fica guardada |
|---|---|---|
| Claude | Configurações, Privacy, "Help improve our AI models" | modo anônimo |
| ChatGPT | Configurações, Data controls, "Improve the model for everyone" | chat temporário |
| Gemini | Configurações, Histórico, desmarcar o conteúdo do chat | chat temporário |
| Grok | no grok.com: Configurações, Dados, "Improve the Model"; no X: Privacidade e segurança, na parte do Grok | Private Chat |

Nos quatro casos, o ajuste vale para conversas novas. E em nenhum deles o modo privado é motivo para colar dados pessoais de outras pessoas. Releia a aula sobre LGPD no módulo 11.

### O que cada uma pede no prompt

| Ferramenta | Ênfase do guia oficial |
|---|---|
| Claude | ser explícito e dizer o porquê; exemplos em tags; pedir o tamanho da resposta; tom normal, sem maiúsculas de ordem |
| ChatGPT | prompt enxuto; começar pelo resultado e definir quando parar; dizer quando assumir e seguir |
| Gemini | curto e direto; material antes, pergunta no fim; pedir mais texto, porque a resposta padrão é enxuta |
| Grok | tarefa, restrições e formato de forma direta; pedir fontes e período |

O que as quatro têm em comum é maior do que as diferenças. Nenhuma recomenda mais "pense passo a passo": todas mandam ajustar o nível de raciocínio. Todas pedem contexto, formato e critério de pronto. É o módulo 5.

### Quanto pagar

Assinar o plano mais alto das quatro é jogar dinheiro fora. Um caminho razoável:

1. Um plano pago na sua casa, no nível que cobre o seu uso real.
2. As outras três no plano gratuito, até uma delas provar que merece.
3. A cada três meses, olhe o medidor de uso de cada uma. Suba o plano onde você bate no limite toda semana e desça onde sobra.

Para construir, lembre que API é cobrada à parte da assinatura, por token. A calculadora do módulo 7 mostra quanto um projeto pequeno custa por mês, e costuma ser menos do que se imagina.

### Revisão de três em três meses

Marque na agenda. Em meia hora:

- Leia as notas de versão das quatro. O que entrou e o que foi aposentado?
- Refaça os seus três testes de sempre nas quatro.
- Limpe memórias, instruções e skills que ficaram velhas.
- Reveja planos e configurações de privacidade, que às vezes mudam de lugar.

> [!resumo]
> Escolha pela tarefa, mantenha uma casa, use as outras como especialistas e confira o que importa em uma segunda ferramenta.
