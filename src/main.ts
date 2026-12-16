import { readFileSync } from "node:fs";
import { analisar, resumoTexto } from "./grafo.ts";
import { analiseDemo } from "./demo.ts";
import { graficoSVG } from "./grafico.ts";
import { servir, PORTA, VERSAO } from "./servidor.ts";

const USO = `ARA 797 — Grafo de Chamadas (ponto de ônibus do código)
Quem chama quem: ciclos, profundidade, impacto e paradas movimentadas.
Nada sai da máquina.

Uso:
  ara797 demo                                   análise determinística da lojinha fictícia
  ara797 analisar exemplo/grafo.json            resumo do grafo
  ara797 analisar exemplo/grafo.json --json     análise completa em JSON
  ara797 analisar exemplo/grafo.json --impacto log
  ara797 analisar exemplo/grafo.json --caminho main processarFila
  ara797 grafico                                mapa de linhas em SVG (stdout)
  ara797 serve                                  interface web em http://127.0.0.1:${PORTA}
  ara797 --version | --help

Formato do grafo: { "funcoes": [{ "nome": "main", "arquivo": "app.ts", "chama": ["log"] }],
                    "entradas": ["main"] }
`;

const [comando, ...resto] = process.argv.slice(2);
try {
  switch (comando) {
    case undefined:
    case "--help":
    case "-h":
      process.stdout.write(USO);
      break;
    case "--version":
    case "-v":
      console.log("ara797", VERSAO);
      break;
    case "demo":
      process.stdout.write(resumoTexto(analiseDemo()));
      break;
    case "grafico":
      process.stdout.write(graficoSVG());
      break;
    case "serve":
      servir();
      break;
    case "analisar": {
      let arquivo: string | undefined;
      let impacto: string | undefined;
      let caminho: [string, string] | undefined;
      for (let i = 0; i < resto.length; i++) {
        if (resto[i] === "--impacto") impacto = resto[++i];
        else if (resto[i] === "--caminho") caminho = [resto[i + 1], resto[i + 2]], i += 2;
        else if (!resto[i].startsWith("--") && !arquivo) arquivo = resto[i];
      }
      if (!arquivo) { console.error("informe o arquivo do grafo JSON"); process.exit(1); }
      const grafo = JSON.parse(readFileSync(arquivo, "utf8")) as unknown;
      const analise = analisar(grafo, { impacto, caminho });
      if (resto.includes("--json")) console.log(JSON.stringify(analise, null, 2));
      else process.stdout.write(resumoTexto(analise));
      break;
    }
    default:
      console.error(`comando desconhecido: ${comando}\n`);
      process.stderr.write(USO);
      process.exit(1);
  }
} catch (e) {
  console.error(`erro: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
}
