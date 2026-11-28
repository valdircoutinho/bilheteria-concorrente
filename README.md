# Bilheteria concorrente

Projeto final de Paradigmas de Linguagens de Programação. Enunciado completo no Blackboard.

Os arquivos de `src/` que vocês escrevem já existem, vazios; o `tipos.ts` e o `servidor.ts` vêm prontos. O que vai em cada um está no passo
indicado do enunciado:

| Arquivo | Passo do enunciado |
| :--- | :--- |
| `src/tipos.ts` (pronto) | 1: os tipos |
| `src/regras.ts` | 2: meia-entrada |
| `src/preco.ts` | 3: preço (funcional) |
| `src/dominio.ts` | 4: evento e erros (orientado a objetos) |
| `src/bilheteria.ts` | 5: a venda, onde a concorrência aparece |
| `src/servidor.ts` (pronto) e `src/main.ts` | 6: ligar o servidor |

Não alterem `src/pagamento.ts`, `src/servidor.ts`, `src/bench.ts` nem `testes/`: a correção usa os originais.

Para começar, sigam o `GUIA.md`. Depois dele, os comandos são:

```bash
npm install
npm test          # correção automática: mostra os pontos
npm start         # serviço em http://localhost:3000
npm run bench     # com o serviço no ar: 200 pedidos simultâneos no evento 1, dois por poltrona
```

Exemplo de pedido:

```bash
curl -X POST localhost:3000/reservas -H 'Content-Type: application/json' \
  -d '{"eventoId":1,"ingressos":[{"nome":"Ana","idade":20,"estudante":true,"pcd":false,"poltrona":7}]}'
```

---

## Preencham (avaliado no vídeo)

**Link do vídeo:** https://youtu.be/HmNZdsJnxRY

### Integrantes

| Nome | Usuário do GitHub | Parte principal |
|---|---|---|
| Valdir Coutinho | [@valdircoutinho](https://github.com/valdircoutinho) | Implementação e explicação do projeto |
| | | |
### Decisões

1. **Concorrência.** Como vocês garantem que duas pessoas não ficam com a mesma poltrona? Onde estava o
   `await` perigoso?

   No `Bilheteria.reservar`, as poltronas são marcadas com `evento.reservar(poltronas)` **antes** do
   `await` do pagamento. O Node roda o JavaScript numa linha só e só troca de pedido num `await`. Por isso
   o trecho entre o começo do método e o `await` roda inteiro, sem outro pedido no meio: conferir se a
   poltrona está livre e marcá-la acontecem de uma vez só. O `await` perigoso é o da cobrança
   (`await pagar(total)`). Se as poltronas fossem marcadas só depois dele, os quatro pedidos da mesma
   poltrona veriam a poltrona livre, os quatro seriam cobrados e só depois um deles descobriria que ela
   já tinha dono. Dois cuidados completam a solução. O `comTempoLimite` (`Promise.race` contra um
   relógio) garante que ninguém fica preso numa operadora travada. E se o pagamento falha ou o tempo
   acaba, as poltronas são devolvidas com `evento.liberar` e o pedido recebe `PagamentoErro`.

2. **OO.** O que o `Evento` esconde e por quê? Por que o `reservar` é tudo ou nada? Por que os erros são uma hierarquia de classes?

   O `Evento` esconde a lista de poltronas vendidas num campo privado `#vendidas`. De fora só dá para
   ler `disponivel`, que é um `get` sem setter, e qualquer mudança passa por `reservar` e `liberar`, que
   validam antes. Assim ninguém vende uma poltrona inexistente ou repetida contornando as regras.
   O `reservar` é tudo ou nada porque um pedido é de uma família: ou todos sentam, ou ninguém compra.
   Ele confere tudo primeiro (lista vazia, poltrona fora da faixa, repetida, já vendida) e só no fim
   marca. Se desse erro no meio, ficariam poltronas presas sem ninguém pagar. Os erros são uma hierarquia
   porque todos são "erro de negócio" (`ErroDeNegocio`), mas cada um sabe o próprio `status` HTTP. O
   servidor só faz `erro instanceof ErroDeNegocio` e responde `erro.status`, sem um `if` por tipo de erro.
   Um erro novo é só uma nova subclasse.

3. **Funcional.** O que ganhamos com `preco.ts` puro? Como vocês testariam ele sem subir o servidor?

   As funções não dependem de estado nem alteram nada: a mesma entrada dá sempre a mesma saída. Isso
   torna o cálculo previsível, fácil de reaproveitar (as fábricas `valorDoIngresso` e `aplicarTaxa`
   criam funções já configuradas) e seguro com concorrência, porque não há estado compartilhado para
   corromper. O `montarIngressos` recebe a regra da meia como parâmetro, então dá para trocar a regra
   sem mexer no cálculo. Para testar, basta importar e chamar, por exemplo
   `assert.equal(calcularTotal([{..., valor: 50}, {..., valor: 100}]), 165)`, sem servidor, sem
   operadora e sem mocks. É o que os testes de `preco.ts` fazem.

4. **Se fosse em outro paradigma.** Escolham uma das partes e expliquem como ficaria em outro
   paradigma, e se ficaria melhor ou pior.

   O preço em estilo imperativo/OO seria uma classe `CalculadoraDePreco` com um `for` que percorre as
   pessoas, faz `push` num array e acumula o total numa variável `let`. Funciona, mas fica pior: há
   estado mutável (o acumulador, o array), a ordem das instruções importa e fica mais fácil errar (por
   exemplo, esquecer de zerar o acumulador entre chamadas). Também ficaria mais difícil trocar a regra
   da meia sem herança ou `if`. A versão funcional diz *o que* é calculado (`map` transforma pessoas em
   ingressos, `reduce` soma) e não *como* percorrer. Já para o `Evento` o OO é melhor que o funcional:
   ele tem estado que muda de verdade (poltronas vendidas), e encapsular esse estado atrás de métodos
   que validam é exatamente o que a OO oferece.

5. **Concorrente × paralelo.** O Node roda o JavaScript numa linha só: os pedidos de vocês são
   concorrentes, não paralelos. O que mudaria se a venda rodasse em vários núcleos ao mesmo tempo?

   Hoje a garantia vem de o trecho "confere e marca" do `evento.reservar` ser síncrono: nenhum outro
   pedido roda no meio dele. Com vários núcleos executando ao mesmo tempo sobre a mesma memória, dois
   pedidos poderiam conferir a mesma poltrona no mesmo instante, ver as duas livres e marcar as duas
   (condição de corrida). Seria preciso exclusão mútua explícita: um lock/mutex por evento (ou
   `Atomics` sobre `SharedArrayBuffer` em worker threads), operações atômicas tipo compare-and-swap, ou
   levar a decisão para um lugar único, como uma transação no banco com `UNIQUE (evento, poltrona)` ou
   `SELECT ... FOR UPDATE`, ou um único processo dono das poltronas recebendo mensagens numa fila. O
   ganho seria vazão de CPU. Aqui o gargalo é esperar a operadora, e isso a concorrência com `await`
   já resolve.

### Resultados do bench

| Cenário | Pedidos | Tempo (ms) | Vendidos | Poltrona ocupada | Falha de pagamento |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Padrão (`main.ts`) | 200 | 413 | 90 | 100 | 10 |

O bench ocupa as poltronas do evento 1: para rodar de novo, parem o `npm start` (Ctrl+C) e subam outra
vez.

O que os números mostram: os 200 pedidos (dois por poltrona) terminaram em cerca de 400 ms, embora
cada cobrança demore 80 ms. Um a um levariam pelo menos 200 × 80 = 16 s. Isso mostra que enquanto um
pedido espera a operadora no `await`, os outros são atendidos. Nenhuma poltrona foi vendida duas vezes:
exatamente 100 pedidos (o segundo de cada poltrona) receberam 409 sem serem cobrados, porque a poltrona
já estava marcada antes do pagamento do primeiro. Os 10 com 502 são os ~10% de falhas da operadora
falsa. Nesses casos as poltronas foram devolvidas, e por isso o evento 1 terminou com 10 disponíveis
(100 − 90 vendidos), não com 0.
