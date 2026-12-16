# ARA 797 — Grafo de Chamadas

![Demo do ARA 797: ônibus percorrendo as chamadas e paradas acendendo](assets/demo.gif)

<p align="center"><img src="assets/logo.svg" alt="Logo do ARA 797: ônibus 797 sobre linhas e paradas" width="180"></p>

> **Quem chama quem, linha por linha do seu código.** Cada arquivo é uma linha de
> ônibus, cada função é uma parada, e chamada para outro arquivo é baldeação.

O ARA 797 analisa o grafo de chamadas de um sistema e responde, sem sair da sua
máquina: onde estão os **ciclos** (linhas que giram em círculo), qual a
**profundidade** de cada função a partir das entradas, quais funções estão
**inalcançáveis** (nenhum ônibus chega), quais são os **hotspots** (paradas mais
movimentadas) e qual o **impacto** de mudar uma função — quem sente a mudança,
transitivamente, e a que distância.

![Print da interface: mapa de linhas de ônibus com paradas, baldeações e ciclo](assets/print.png)

## O que ele faz

- **Adjacência completa**: quem cada função chama (`chama`) e quem chama ela (`chamadaPor`).
- **Fan-in / fan-out** por função e **hotspots** ranqueados (pontuação = 2×fan-in + fan-out).
- **Ciclos** por componentes fortemente conexos (algoritmo de Tarjan), incluindo auto-chamada.
- **Profundidade BFS** a partir das funções de entrada e lista de **inalcançáveis**.
- **Impacto reverso**: ao mudar a função X, todas as afetadas com a distância até X —
  e o aviso se a mudança volta em ciclo até a própria X.
- **Menor caminho** de chamadas entre duas funções (a rota do ônibus).
- **Linhas por arquivo**: chamadas internas × **baldeações** (chamadas que cruzam de arquivo).
- Validação honesta: função duplicada, referência desconhecida ou formato errado
  são rejeitados com mensagem clara, sem análise pela metade.

## Formato de entrada

```json
{
  "entradas": ["main"],
  "funcoes": [
    { "nome": "main", "arquivo": "app.ts", "chama": ["rotear", "log"] },
    { "nome": "rotear", "arquivo": "api.ts", "chama": ["autenticar"] }
  ]
}
```

O exemplo completo (lojinha fictícia com ciclo na fila de notificações, função
legada inalcançável e `log` como hotspot) está em
[`exemplo/grafo.json`](exemplo/grafo.json) — idêntico à demo embutida.

## Demo (saída real)

`./bin/ara797 demo` produz exatamente isto, offline e determinístico:

```text
ARA 797 — Grafo de Chamadas (quem chama quem)
Funções: 16 · chamadas: 23 · arquivos/linhas: 7 · baldeações: 16
Entradas: main · profundidade máxima: 5

Linhas (arquivo = linha de ônibus, função = parada):
  api.ts: rotear → autenticar (internas 1, baldeações 4)
  app.ts: main (internas 0, baldeações 2)
  db.ts: buscarUsuario → buscarPedidos (internas 0, baldeações 2)
  fila.ts: notificar → enfileirar → processarFila (internas 3, baldeações 1)
  legado.ts: legadoImportar (internas 0, baldeações 1)
  pedidos.ts: listarPedidos → criarPedido → validar → salvarPedido → auditar (internas 3, baldeações 6)
  util.ts: formatar → log (internas 0, baldeações 0)

Paradas por profundidade:
  main (app.ts) — prof. 0, fan-in 0, fan-out 2
  log (util.ts) — prof. 1, fan-in 7, fan-out 0
  rotear (api.ts) — prof. 1, fan-in 1, fan-out 3
  autenticar (api.ts) — prof. 2, fan-in 1, fan-out 2
  criarPedido (pedidos.ts) — prof. 2, fan-in 1, fan-out 3
  listarPedidos (pedidos.ts) — prof. 2, fan-in 1, fan-out 2
  buscarPedidos (db.ts) — prof. 3, fan-in 1, fan-out 1
  buscarUsuario (db.ts) — prof. 3, fan-in 1, fan-out 1
  formatar (util.ts) — prof. 3, fan-in 3, fan-out 0
  notificar (fila.ts) — prof. 3, fan-in 2, fan-out 1 [em ciclo]
  salvarPedido (pedidos.ts) — prof. 3, fan-in 1, fan-out 2
  validar (pedidos.ts) — prof. 3, fan-in 1, fan-out 1
  auditar (pedidos.ts) — prof. 4, fan-in 1, fan-out 1
  enfileirar (fila.ts) — prof. 4, fan-in 1, fan-out 1 [em ciclo]
  processarFila (fila.ts) — prof. 5, fan-in 1, fan-out 2 [em ciclo]
  legadoImportar (legado.ts) — inalcançável, fan-in 0, fan-out 1 [sem ônibus]

Ciclos (1):
  enfileirar ⇄ notificar ⇄ processarFila

Inalcançáveis (1): legadoImportar

Hotspots (paradas mais movimentadas, pontuação = 2×fan-in + fan-out):
  log (util.ts) — fan-in 7, fan-out 0, 14 pts
  formatar (util.ts) — fan-in 3, fan-out 0, 6 pts
  notificar (fila.ts) — fan-in 2, fan-out 1, 5 pts
  criarPedido (pedidos.ts) — fan-in 1, fan-out 3, 5 pts
  rotear (api.ts) — fan-in 1, fan-out 3, 5 pts

Impacto de mudar log: 12 função(ões) afetada(s)
  auditar (distância 1)
  autenticar (distância 1)
  buscarPedidos (distância 1)
  buscarUsuario (distância 1)
  main (distância 1)
  processarFila (distância 1)
  salvarPedido (distância 1)
  criarPedido (distância 2)
  enfileirar (distância 2)
  listarPedidos (distância 2)
  rotear (distância 2)
  notificar (distância 3)

Caminho main → processarFila: main → rotear → criarPedido → notificar → enfileirar → processarFila
```

## Mapa de linhas (grafico.svg)

Gerado pelo próprio código (`./bin/ara797 grafico`), determinístico byte a byte:
coluna = profundidade, fileira = arquivo/linha, tracejado = baldeação,
anel vermelho = ciclo, ✕ = inalcançável.

![Mapa de linhas de ônibus gerado pelo ARA 797](assets/grafico.svg)

## Como rodar

Requer Node.js 22+ (type stripping nativo). Zero dependências.

```sh
./bin/ara797 demo                                   # demo determinística
./bin/ara797 analisar exemplo/grafo.json            # resumo do seu grafo
./bin/ara797 analisar exemplo/grafo.json --json     # análise completa em JSON
./bin/ara797 analisar exemplo/grafo.json --impacto log
./bin/ara797 analisar exemplo/grafo.json --caminho main processarFila
./bin/ara797 grafico > mapa.svg                     # mapa de linhas em SVG
./bin/ara797 serve                                  # http://127.0.0.1:7970
./bin/ara797 --version
```

Ou via Makefile: `make demo`, `make test`, `make grafico`, `make serve`,
`make assets`, `make check`.

## Interface web

`serve` abre o **ponto de ônibus do código** em `http://127.0.0.1:7970`: placa do
ponto, mapa das linhas desenhado em SVG inline (sem CDN), quadro de movimento
(hotspots, ciclos, inalcançáveis, impacto) e o fiscal — um formulário para colar
outro grafo JSON, escolher a função de impacto e redesenhar o trajeto na hora.

## API JSON

| Rota | Descrição |
| --- | --- |
| `GET /api/health` | `{"ok":true,"agente":"ara797","nome":"Grafo de Chamadas","versao":"1.0.0","porta":7970}` |
| `GET /api/demo` | Análise completa da demo (com impacto de `log` e caminho `main → processarFila`) |
| `POST /api/analisar` | Corpo: o grafo `{funcoes, entradas}`, opcionalmente com `"impacto": "log"` e `"caminho": ["main","auditar"]`. Erro de validação → HTTP 400 com `{"erro": "..."}` |

## Testes

```sh
node --test tests/*.test.ts   # ou: make test
make check                    # testes + grafico idêntico ao asset + demo + exemplo
```

16 testes `node:test` cobrindo: ciclos/SCC (incl. auto-chamada e DAG),
profundidade BFS, impacto reverso com distâncias e volta em ciclo, caminho e
sem-rota, inalcançáveis, hotspots, entrada inválida/referência desconhecida/
duplicada, exemplo idêntico à demo, grafico determinístico e o servidor
(health/demo/POST/página/400).

## Estrutura

```text
src/grafo.ts      núcleo: validação, Tarjan, BFS, impacto, caminho, resumo
src/demo.ts       grafo fictício determinístico (= exemplo/grafo.json)
src/grafico.ts    mapa de linhas de ônibus em SVG
src/pagina.ts     página do ponto de ônibus
src/servidor.ts   API JSON em 127.0.0.1:7970
src/main.ts       CLI
tests/            node:test (núcleo + servidor)
tools/            make_assets.py (print.png + demo.gif via PIL)
assets/           logo.svg, print.png, demo.gif, grafico.svg
```

## Privacidade

Local e privado por desenho: o servidor escuta só em `127.0.0.1:7970`, não há
rede externa, CDN, telemetria nem dependências. O grafo que você analisa nunca
sai da sua máquina.

## Licença

MIT — Copyright (c) 2026 allyxzs. Veja [LICENSE](LICENSE).
