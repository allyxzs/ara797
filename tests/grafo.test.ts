import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { analisar, caminhoEntre, ciclosDe, impactoDe, validarGrafo } from "../src/grafo.ts";
import { GRAFO_DEMO, analiseDemo } from "../src/demo.ts";
import { graficoSVG } from "../src/grafico.ts";

test("demo: totais, ciclo da fila, inalcançável e hotspot log", () => {
  const a = analiseDemo();
  assert.equal(a.totais.funcoes, 16);
  assert.equal(a.totais.arquivos, 7);
  assert.deepEqual(a.ciclos, [["enfileirar", "notificar", "processarFila"]]);
  assert.deepEqual(a.inalcancaveis, ["legadoImportar"]);
  assert.equal(a.hotspots[0].nome, "log");
  assert.equal(a.hotspots[0].fanIn, 7);
  assert.equal(a.hotspots[0].pontuacao, 14);
});

test("exemplo/grafo.json é idêntico à demo embutida", () => {
  const arquivo = JSON.parse(readFileSync(new URL("../exemplo/grafo.json", import.meta.url), "utf8"));
  assert.deepEqual(validarGrafo(arquivo), GRAFO_DEMO);
  assert.deepEqual(analisar(arquivo).totais, analiseDemo().totais);
});

test("profundidade BFS a partir das entradas", () => {
  const a = analiseDemo();
  const prof = new Map(a.funcoes.map((f) => [f.nome, f.profundidade]));
  assert.equal(prof.get("main"), 0);
  assert.equal(prof.get("rotear"), 1);
  assert.equal(prof.get("criarPedido"), 2);
  assert.equal(prof.get("notificar"), 3);
  assert.equal(prof.get("processarFila"), 5);
  assert.equal(prof.get("legadoImportar"), null);
  assert.equal(a.totais.profundidadeMaxima, 5);
});

test("fan-in/fan-out e baldeações por linha", () => {
  const a = analiseDemo();
  const rotear = a.funcoes.find((f) => f.nome === "rotear")!;
  assert.equal(rotear.fanOut, 3);
  assert.deepEqual(rotear.chamadaPor, ["main"]);
  const pedidos = a.linhas.find((l) => l.arquivo === "pedidos.ts")!;
  assert.equal(pedidos.funcoes.length, 5);
  assert.ok(pedidos.baldeacoes > 0);
  assert.equal(a.totais.baldeacoes, a.linhas.reduce((s, l) => s + l.baldeacoes, 0));
});

test("SCC: auto-chamada é ciclo; DAG não tem ciclo", () => {
  const comAuto = validarGrafo({
    entradas: ["a"],
    funcoes: [
      { nome: "a", arquivo: "x.ts", chama: ["a", "b"] },
      { nome: "b", arquivo: "x.ts", chama: [] },
    ],
  });
  assert.deepEqual(ciclosDe(comAuto), [["a"]]);
  const dag = validarGrafo({
    entradas: ["a"],
    funcoes: [
      { nome: "a", arquivo: "x.ts", chama: ["b", "c"] },
      { nome: "b", arquivo: "x.ts", chama: ["c"] },
      { nome: "c", arquivo: "y.ts", chama: [] },
    ],
  });
  assert.deepEqual(ciclosDe(dag), []);
});

test("impacto reverso: mudar log afeta quem chama, com distâncias", () => {
  const imp = impactoDe(GRAFO_DEMO, "log");
  assert.equal(imp.total, 12); // todos menos log, formatar, validar e legadoImportar
  assert.equal(imp.afetadas.find((x) => x.nome === "main")!.distancia, 1);
  assert.equal(imp.afetadas.find((x) => x.nome === "rotear")!.distancia, 2);
  assert.equal(imp.voltaEmCiclo, false);
  const impCiclo = impactoDe(GRAFO_DEMO, "notificar");
  assert.equal(impCiclo.voltaEmCiclo, true);
  assert.throws(() => impactoDe(GRAFO_DEMO, "naoExiste"), /desconhecida/);
});

test("caminho entre duas funções e sem rota", () => {
  assert.deepEqual(caminhoEntre(GRAFO_DEMO, "main", "processarFila"),
    ["main", "rotear", "criarPedido", "notificar", "enfileirar", "processarFila"]);
  assert.equal(caminhoEntre(GRAFO_DEMO, "log", "main"), null);
  assert.deepEqual(caminhoEntre(GRAFO_DEMO, "log", "log"), ["log"]);
  assert.throws(() => caminhoEntre(GRAFO_DEMO, "log", "x"), /desconhecida/);
});

test("entrada inválida e referência desconhecida são rejeitadas", () => {
  assert.throws(() => validarGrafo(null), /inválido/);
  assert.throws(() => validarGrafo({ funcoes: [], entradas: [] }), /não vazia/);
  assert.throws(() => validarGrafo({ funcoes: [{ nome: "a", arquivo: "x", chama: ["fantasma"] }], entradas: ["a"] }),
    /referência desconhecida: a → fantasma/);
  assert.throws(() => validarGrafo({ funcoes: [{ nome: "a", arquivo: "x", chama: [] }], entradas: ["zzz"] }),
    /referência desconhecida/);
  assert.throws(() => validarGrafo({
    funcoes: [
      { nome: "a", arquivo: "x", chama: [] },
      { nome: "a", arquivo: "y", chama: [] },
    ], entradas: [],
  }), /duplicada/);
  assert.throws(() => validarGrafo({ funcoes: [{ nome: "a", chama: [] }], entradas: [] }), /arquivo/);
});

test("sem entradas: tudo inalcançável, profundidade máxima 0", () => {
  const a = analisar({ funcoes: [{ nome: "a", arquivo: "x.ts", chama: [] }], entradas: [] });
  assert.deepEqual(a.inalcancaveis, ["a"]);
  assert.equal(a.totais.profundidadeMaxima, 0);
});

test("grafico SVG é determinístico e desenha linhas/paradas", () => {
  const um = graficoSVG();
  assert.equal(um, graficoSVG());
  assert.match(um, /PONTO ARA 797/);
  assert.match(um, /pedidos\.ts/);
  assert.match(um, /legadoImportar/);
  assert.match(um, /stroke-dasharray/);
});
