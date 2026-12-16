import { createServer, type Server, type ServerResponse } from "node:http";
import { analisar } from "./grafo.ts";
import { analiseDemo } from "./demo.ts";
import { paginaHTML } from "./pagina.ts";

export const PORTA = 7970;
export const VERSAO = "1.0.0";

function json(res: ServerResponse, status: number, valor: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(valor, null, 2));
}

export function criarServidor(): Server {
  return createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    if (url.pathname === "/" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(paginaHTML());
    } else if (url.pathname === "/api/health") {
      json(res, 200, { ok: true, agente: "ara797", nome: "Grafo de Chamadas", versao: VERSAO, porta: PORTA });
    } else if (url.pathname === "/api/demo") {
      json(res, 200, analiseDemo());
    } else if (url.pathname === "/api/analisar" && req.method === "POST") {
      let corpo = "";
      req.on("data", (c) => { corpo += c; if (corpo.length > 2_000_000) req.destroy(); });
      req.on("end", () => {
        try {
          const dados = JSON.parse(corpo) as Record<string, unknown>;
          const grafo = (dados.grafo as unknown) ?? dados;
          const impacto = typeof dados.impacto === "string" && dados.impacto ? dados.impacto : undefined;
          const caminhoBruto = dados.caminho;
          const caminho = Array.isArray(caminhoBruto) && caminhoBruto.length === 2 &&
            caminhoBruto.every((x) => typeof x === "string")
            ? (caminhoBruto as [string, string]) : undefined;
          json(res, 200, analisar(grafo, { impacto, caminho }));
        } catch (e) {
          json(res, 400, { erro: e instanceof Error ? e.message : "JSON inválido" });
        }
      });
    } else {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("não encontrado");
    }
  });
}

export function servir(): void {
  criarServidor().listen(PORTA, "127.0.0.1", () =>
    console.log(`ARA 797 Grafo de Chamadas em http://127.0.0.1:${PORTA} (só localhost)`));
}
