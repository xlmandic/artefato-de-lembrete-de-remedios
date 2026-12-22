# artefato-de-lembrete-de-remedios

Página única para controlar os remédios do dia, feita para rodar como artifact do Claude e ser usada no celular. Esta é a versão sem dados pessoais: ela abre com dois itens de exemplo e cada pessoa monta a própria lista.

## O que a página faz

- **Lista do dia:** Manhã (8h), Tarde (15h) e Noite (20h30), com um toque para marcar cada remédio e a hora em que foi tomado. A hora pode ser corrigida, e dias anteriores podem ser abertos e ajustados.
- **Meus remédios:** adicionar, editar e tirar remédios. Cada um pode ser de horário fixo ou "de tempos em tempos" (a cada tantas horas ou dias), ter prazo em dias, alerta ligado ou desligado e o tempo de uso ("há quanto tempo toma").
- **Abas:** uma aba por tratamento, com nome e o campo "Para que é" (a doença ou o transtorno).
- **Alerta com som:** com a página aberta, uma faixa aparece e o som insiste até a pessoa marcar, adiar 10 minutos ou desligar aquela dose.
- **Entender o tratamento:** a pedido, o Claude escreve e a página guarda uma explicação da doença informada, de cada remédio, de todos juntos e do que o tempo de uso costuma causar. Quando há mais de uma aba, a explicação também considera os remédios das outras, para apontar o que não combina.
- **Comentários:** uma caixa em cada horário. O "+" anexa fotos e PDF, que ficam guardados com o comentário e abrem em tela cheia. "Perguntar ao Claude" responde ao comentário e lê os arquivos anexados.
- **Histórico, regularidade de 14 dias e resumo para a consulta.**

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `index.html` | A página inteira: HTML, CSS e JavaScript, sem dependências além da fonte Jost e do leitor de PDF [pdf.js](https://github.com/mozilla/pdf.js) 3.11.174, que só é carregado (de jsDelivr ou unpkg, conferido por soma) quando um PDF é aberto. |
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
- Anexos: até 6 arquivos por comentário, de até 32 MB cada. Entram JPG, PNG, WebP, GIF e PDF; Word, Excel e HEIC não entram. Fotos grandes são reduzidas para cerca de 7 megapixels. Um PDF longo é lido até a 12ª página, e PDF com senha não é lido.
- O som precisa de um toque na tela para ser liberado pelo navegador e não toca com o celular bloqueado.
- Os horários de Manhã, Tarde e Noite são fixos no código (`PER`, no começo do script da página).
- Esta versão foi conferida com um teste automático de abertura e das funções principais num navegador simulado. A suíte completa de testes não está neste repositório, e nada foi testado num celular de verdade.
