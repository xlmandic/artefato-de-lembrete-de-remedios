# artefato-de-lembrete-de-remedios

Página única para controlar os remédios do dia, feita para rodar como artifact do Claude e ser usada no celular. Esta é a versão sem dados pessoais: ela abre com dois itens de exemplo e cada pessoa monta a própria lista.

## O que a página faz

- **Lista do dia:** Manhã (8h), Tarde (15h) e Noite (20h30), com um toque para marcar cada remédio e a hora em que foi tomado. A hora pode ser corrigida, e dias anteriores podem ser abertos e ajustados.
- **Meus remédios:** adicionar, editar e tirar remédios. Cada um pode ser de horário fixo ou "de tempos em tempos" (a cada tantas horas ou dias), ter prazo em dias, alerta ligado ou desligado e o tempo de uso ("há quanto tempo toma").
- **Abas:** uma aba por tratamento, com nome e o campo "Para que é" (a doença ou o transtorno).
- **Alerta com som:** com a página aberta, uma faixa aparece e o som insiste até a pessoa marcar, adiar 10 minutos ou desligar aquela dose.
- **Entender o tratamento:** a pedido, o Claude escreve e a página guarda uma explicação da doença informada, de cada remédio, de todos juntos e do que o tempo de uso costuma causar. Quando há mais de uma aba, a explicação também considera os remédios das outras, para apontar o que não combina.
- **Comentários:** uma caixa em cada horário. O "+" anexa fotos e PDF, que ficam guardados com o comentário e abrem em tela cheia. Foto HEIC (iPhone, Samsung) ou AVIF é convertida para JPG na própria página antes de ser guardada. "Perguntar ao Claude" responde ao comentário e lê os arquivos anexados.
- **Comparação de fotos:** quando o comentário tem uma foto e há outra foto em um comentário anterior da mesma aba, o Claude recebe as duas e começa a resposta dizendo se parece melhor, igual ou pior. Serve para acompanhar uma lesão ou uma parte do corpo ao longo dos dias. "Anterior" é o comentário com foto de um dia anterior, ou de mais cedo no mesmo dia. A resposta mostra qual foto anterior foi enviada, e foto de papel (laudo, receita) não entra como "anterior".
- **Histórico, regularidade de 14 dias e resumo para a consulta.**

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `index.html` | A página inteira: HTML, CSS e JavaScript. Fora dela só vêm a fonte Jost e duas bibliotecas, buscadas de jsDelivr ou unpkg em versão fixa e conferidas por soma, e só na hora em que são necessárias: o leitor de PDF [pdf.js](https://github.com/mozilla/pdf.js) 3.11.174, quando um PDF é aberto, e o conversor [libheif-js](https://github.com/catdad-experiments/libheif-js) 1.23.7 (LGPL-3.0), quando uma foto HEIC é anexada num navegador que não a abre sozinho. |
| `aviso.py` | Script que calcula a notificação do celular a partir dos dados salvos pela página. |

## Como usar

1. Peça ao Claude para criar um artifact com o `index.html` deste repositório, declarando as capacidades `{"db": {}, "sample": {"images": true}, "assets": {}}`: guardar dados, perguntar ao Claude (com imagens) e guardar arquivos.
2. Abra a página, vá em "Meus remédios", tire os dois exemplos e cadastre a sua lista.
3. Mantenha o artifact privado. Os dados ficam no banco do próprio artifact, nas coleções `days` (marcações), `plans` (a lista, um retrato por dia em que ela mudou), `notes` (comentários) e `guides` (explicações geradas). Fotos e PDF anexados ficam nos arquivos do artifact: quem puder abrir a página pode vê-los.

Sem as capacidades, a página abre e marca os remédios só no aparelho, e as funções que dependem do Claude ficam desativadas.

## Aviso no celular (opcional)

A página só toca com a tela aberta. Para avisar com a página fechada, dá para criar tarefas agendadas do Claude (por exemplo às 7h50, 14h50 e 20h20) que leem o banco do artifact, rodam o `aviso.py` e mandam uma notificação. Cada tarefa:

1. lê as coleções `plans` e `days` do artifact para uma pasta;
2. roda `python3 -I aviso.py <pasta> <m|t|n>`, em que `m`, `t` e `n` são manhã, tarde e noite;
3. se a saída for `NADA`, não avisa; caso contrário, envia o texto como notificação.

A mensagem traz só quantidades e horários, sem nomes de remédios, porque aparece na tela de bloqueio. Exemplo: `Em 10 min, tarde (15h): 2 remédios · Falta marcar: manhã (1)`.

O `aviso.py` usa o fuso de Brasília (UTC−3) e os mesmos horários da página. Quem mudar os horários na página precisa mudar também as constantes `PER` e `NEXT` do script.

## Limites

- A página não é orientação médica. Ela acompanha o que a pessoa toma e não diz para mudar, pular ou parar dose.
- As explicações são escritas por um modelo de linguagem com base no que foi cadastrado. São informação geral, podem conter erros e não substituem a consulta.
- Anexos: até 6 arquivos por comentário, de até 32 MB cada. Entram JPG, PNG, WebP, GIF, HEIC, AVIF e PDF; Word e Excel não entram. Fotos grandes são reduzidas para cerca de 7 megapixels. Foto HEIC acima de 26 megapixels não é convertida num navegador que não a abre sozinho (faltaria memória no celular); nesse caso a página pede um print da foto. Um PDF longo é lido até a 12ª página, e PDF com senha não é lido.
- Cada pergunta ao Claude leva no máximo 4 imagens (limite das páginas, lido em 23/12/2026). Com uma foto no comentário, vão a foto inteira, as duas metades dela e uma foto anterior; se sobrar lugar, vão mais fotos anteriores. O que é do comentário de agora nunca perde lugar para foto antiga: com quatro fotos de uma vez, vão as quatro e não há comparação.
- A comparação de fotos descreve só o que aparece na imagem. Luz, ângulo e distância diferentes atrapalham, e foto não mostra dor, calor nem febre. Não é diagnóstico e não substitui o exame de quem trata.
- O som precisa de um toque na tela para ser liberado pelo navegador e não toca com o celular bloqueado.
- Os horários de Manhã, Tarde e Noite são fixos no código (`PER`, no começo do script da página).
- Esta versão foi conferida com um teste automático de abertura e das funções principais num navegador simulado. A página de origem também foi aberta no visualizador de artifacts com serviços de teste (guardar comentário, anexar foto HEIC, perguntar com 4 imagens). A suíte completa de testes não está neste repositório, e nada foi testado num celular de verdade.
