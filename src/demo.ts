import { analisar, type Analise, type GrafoEntrada } from "./grafo.ts";

// Demo determinística e offline: uma lojinha fictícia com ciclo na fila de
// notificações, uma função legada inalcançável e `log` como hotspot.
// Idêntica a exemplo/grafo.json.
export const GRAFO_DEMO: GrafoEntrada = {
  entradas: ["main"],
  funcoes: [
    { nome: "main", arquivo: "app.ts", chama: ["rotear", "log"] },
    { nome: "rotear", arquivo: "api.ts", chama: ["autenticar", "listarPedidos", "criarPedido"] },
    { nome: "autenticar", arquivo: "api.ts", chama: ["buscarUsuario", "log"] },
    { nome: "listarPedidos", arquivo: "pedidos.ts", chama: ["buscarPedidos", "formatar"] },
    { nome: "criarPedido", arquivo: "pedidos.ts", chama: ["validar", "salvarPedido", "notificar"] },
    { nome: "validar", arquivo: "pedidos.ts", chama: ["formatar"] },
    { nome: "salvarPedido", arquivo: "pedidos.ts", chama: ["log", "auditar"] },
    { nome: "auditar", arquivo: "pedidos.ts", chama: ["log"] },
    { nome: "notificar", arquivo: "fila.ts", chama: ["enfileirar"] },
    { nome: "enfileirar", arquivo: "fila.ts", chama: ["processarFila"] },
    { nome: "processarFila", arquivo: "fila.ts", chama: ["notificar", "log"] },
    { nome: "buscarUsuario", arquivo: "db.ts", chama: ["log"] },
    { nome: "buscarPedidos", arquivo: "db.ts", chama: ["log"] },
    { nome: "formatar", arquivo: "util.ts", chama: [] },
    { nome: "log", arquivo: "util.ts", chama: [] },
    { nome: "legadoImportar", arquivo: "legado.ts", chama: ["formatar"] },
  ],
};

export function analiseDemo(): Analise {
  return analisar(GRAFO_DEMO, { impacto: "log", caminho: ["main", "processarFila"] });
}
