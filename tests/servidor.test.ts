import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import { criarServidor, PORTA } from "../src/servidor.ts";
import { GRAFO_DEMO } from "../src/demo.ts";

let servidor: Server;
let base: string;

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  const endereco = servidor.address() as { port: number };
  base = `http://127.0.0.1:${endereco.port}`;
});

after(() => servidor.close());

test("porta oficial é 7970", () => assert.equal(PORTA, 7970));

test("GET /api/health", async () => {
  const r = await fetch(`${base}/api/health`);
  assert.equal(r.status, 200);
  const j = await r.json() as Record<string, unknown>;
  assert.equal(j.ok, true);
  assert.equal(j.agente, "ara797");
  assert.equal(j.porta, 7970);
});

test("GET /api/demo traz ciclo, inalcançável e impacto de log", async () => {
  const j = await (await fetch(`${base}/api/demo`)).json() as {
    ciclos: string[][]; inalcancaveis: string[]; impacto: { alvo: string; total: number };
  };
  assert.deepEqual(j.ciclos, [["enfileirar", "notificar", "processarFila"]]);
  assert.deepEqual(j.inalcancaveis, ["legadoImportar"]);
  assert.equal(j.impacto.alvo, "log");
  assert.equal(j.impacto.total, 12);
});

test("POST /api/analisar analisa grafo enviado, com impacto e caminho", async () => {
  const r = await fetch(`${base}/api/analisar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...GRAFO_DEMO, impacto: "formatar", caminho: ["main", "auditar"] }),
  });
  assert.equal(r.status, 200);
  const j = await r.json() as {
    totais: { funcoes: number };
    impacto: { total: number };
    caminho: { rota: string[] };
  };
  assert.equal(j.totais.funcoes, 16);
  assert.ok(j.impacto.total >= 5);
  assert.deepEqual(j.caminho.rota, ["main", "rotear", "criarPedido", "salvarPedido", "auditar"]);
});

test("POST /api/analisar rejeita referência desconhecida com 400", async () => {
  const r = await fetch(`${base}/api/analisar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ funcoes: [{ nome: "a", arquivo: "x.ts", chama: ["fantasma"] }], entradas: ["a"] }),
  });
  assert.equal(r.status, 400);
  const j = await r.json() as { erro: string };
  assert.match(j.erro, /referência desconhecida/);
});

test("GET / serve a página do ponto de ônibus", async () => {
  const r = await fetch(`${base}/`);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /PONTO DE ÔNIBUS · ARA 797/);
  assert.match(html, /Grafo de Chamadas/);
  assert.match(html, /baldeação/);
  assert.match(html, /id="grafo"/);
});
