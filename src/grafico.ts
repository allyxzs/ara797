import type { Analise } from "./grafo.ts";
import { analiseDemo } from "./demo.ts";

// Mapa de linhas de ônibus em SVG: cada arquivo é uma linha colorida,
// cada função é uma parada, chamada entre arquivos é baldeação (tracejado).
export const CORES_LINHAS = ["#c0392b", "#1d6fb8", "#1e8449", "#d4850a", "#7d3c98", "#117a7a", "#b03a5b", "#5d6d2e"];

export function corDaLinha(indice: number): string {
  return CORES_LINHAS[indice % CORES_LINHAS.length];
}

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export interface Posicao { x: number; y: number; cor: string }

/** Posições determinísticas das paradas: coluna = profundidade, fileira = linha/arquivo. */
export function posicoes(a: Analise): Map<string, Posicao> {
  const maxProf = Math.max(a.totais.profundidadeMaxima, 1);
  const celula = new Map<string, number>();
  const pos = new Map<string, Posicao>();
  a.linhas.forEach((linha, li) => {
    for (const nome of linha.funcoes) {
      const f = a.funcoes.find((x) => x.nome === nome)!;
      const coluna = f.profundidade === null ? maxProf + 1 : f.profundidade;
      const chave = `${li}:${coluna}`;
      const n = celula.get(chave) ?? 0;
      celula.set(chave, n + 1);
      pos.set(nome, {
        x: 210 + coluna * 132,
        y: 118 + li * 74 + (n === 0 ? 0 : n % 2 === 1 ? -19 : 19),
        cor: corDaLinha(li),
      });
    }
  });
  return pos;
}

export function graficoSVG(a: Analise = analiseDemo()): string {
  const pos = posicoes(a);
  const maxProf = Math.max(a.totais.profundidadeMaxima, 1);
  const largura = 210 + (maxProf + 1) * 132 + 90;
  const alturaMapa = 118 + a.linhas.length * 74 + 26;
  const altura = alturaMapa + 74;
  const arquivoDe = new Map(a.funcoes.map((f) => [f.nome, f.arquivo]));
  const partes: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}" font-family="Verdana, sans-serif">`,
    `<rect width="${largura}" height="${altura}" fill="#f7f1de"/>`,
    // grade de ruas do bairro
    ...Array.from({ length: Math.floor(largura / 66) }, (_, i) =>
      `<line x1="${i * 66}" y1="0" x2="${i * 66}" y2="${altura}" stroke="#e7dcbd" stroke-width="10"/>`),
    ...Array.from({ length: Math.floor(altura / 66) }, (_, i) =>
      `<line x1="0" y1="${i * 66}" x2="${largura}" y2="${i * 66}" stroke="#e7dcbd" stroke-width="10"/>`),
    `<rect x="18" y="14" width="430" height="52" rx="8" fill="#17365d"/>`,
    `<text x="36" y="38" font-size="19" font-weight="bold" fill="#ffd94d">PONTO ARA 797 · LINHAS DE CHAMADA</text>`,
    `<text x="36" y="58" font-size="12" fill="#ffffff">arquivo = linha · função = parada · tracejado = baldeação</text>`,
  ];
  // faixa das linhas (fundo) + nome da linha à esquerda
  a.linhas.forEach((linha, li) => {
    const y = 118 + li * 74;
    partes.push(
      `<rect x="14" y="${y - 15}" width="150" height="30" rx="15" fill="${corDaLinha(li)}"/>`,
      `<text x="89" y="${y + 5}" font-size="13" font-weight="bold" fill="#ffffff" text-anchor="middle">${esc(linha.arquivo)}</text>`,
    );
  });
  // trajetos (chamadas)
  for (const f of a.funcoes) {
    const p = pos.get(f.nome)!;
    for (const alvo of f.chama) {
      const q = pos.get(alvo)!;
      const baldeacao = arquivoDe.get(alvo) !== f.arquivo;
      const mx = (p.x + q.x) / 2;
      partes.push(
        `<path d="M ${p.x} ${p.y} C ${mx} ${p.y}, ${mx} ${q.y}, ${q.x} ${q.y}" fill="none" ` +
        `stroke="${baldeacao ? "#8a7f5c" : p.cor}" stroke-width="${baldeacao ? 2 : 5}" ` +
        `stroke-opacity="${baldeacao ? 0.75 : 0.85}"${baldeacao ? ' stroke-dasharray="6 5"' : ""}/>`,
      );
    }
  }
  // paradas
  for (const f of a.funcoes) {
    const p = pos.get(f.nome)!;
    if (f.emCiclo) partes.push(`<circle cx="${p.x}" cy="${p.y}" r="17" fill="none" stroke="#c0392b" stroke-width="3" stroke-dasharray="5 4"/>`);
    partes.push(
      `<circle cx="${p.x}" cy="${p.y}" r="11" fill="${f.inalcancavel ? "#d8d2c0" : "#ffffff"}" ` +
      `stroke="${f.inalcancavel ? "#9a917c" : p.cor}" stroke-width="5"/>`,
    );
    if (f.inalcancavel) {
      partes.push(`<path d="M ${p.x - 6} ${p.y - 6} L ${p.x + 6} ${p.y + 6} M ${p.x + 6} ${p.y - 6} L ${p.x - 6} ${p.y + 6}" stroke="#9a917c" stroke-width="3"/>`);
    }
    partes.push(
      `<text x="${p.x}" y="${p.y + 30}" font-size="11.5" font-weight="bold" text-anchor="middle" ` +
      `fill="${f.inalcancavel ? "#9a917c" : "#263238"}">${esc(f.nome)}</text>`,
    );
  }
  // legenda no rodapé, como quadro de horários do ponto
  const ly = alturaMapa + 6;
  partes.push(
    `<rect x="14" y="${ly}" width="${largura - 28}" height="56" rx="8" fill="#ffffff" stroke="#17365d" stroke-width="2"/>`,
    `<text x="30" y="${ly + 22}" font-size="12.5" fill="#263238">${a.totais.funcoes} paradas · ${a.totais.chamadas} trajetos · ${a.totais.baldeacoes} baldeações · profundidade máx. ${a.totais.profundidadeMaxima}</text>`,
    `<text x="30" y="${ly + 43}" font-size="12.5" fill="#c0392b">anel tracejado = ciclo (${a.ciclos.map((c) => c.join(" ⇄ ")).join("; ") || "nenhum"})</text>`,
    `<text x="${largura - 30}" y="${ly + 43}" font-size="12.5" text-anchor="end" fill="#9a917c">✕ sem ônibus: ${esc(a.inalcancaveis.join(", ") || "nenhuma")}</text>`,
    `</svg>`,
  );
  return partes.join("\n") + "\n";
}
