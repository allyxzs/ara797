// Núcleo do ARA 797 — Grafo de Chamadas: quem chama quem.
// Entrada: { funcoes: [{ nome, arquivo, chama: [...] }], entradas: [...] }
// Tudo local e determinístico: mesma entrada, mesma saída, byte a byte.

export interface FuncaoEntrada {
  nome: string;
  arquivo: string;
  chama: string[];
}

export interface GrafoEntrada {
  funcoes: FuncaoEntrada[];
  entradas: string[];
}

export interface FuncaoAnalisada {
  nome: string;
  arquivo: string;
  chama: string[];
  chamadaPor: string[];
  fanOut: number;
  fanIn: number;
  profundidade: number | null; // BFS a partir das entradas; null = inalcançável
  emCiclo: boolean;
  inalcancavel: boolean;
}

export interface LinhaArquivo {
  arquivo: string;
  funcoes: string[];
  chamadasInternas: number;
  baldeacoes: number; // chamadas que cruzam para outro arquivo
}

export interface Impacto {
  alvo: string;
  afetadas: { nome: string; distancia: number }[];
  total: number;
  voltaEmCiclo: boolean;
}

export interface Analise {
  totais: {
    funcoes: number;
    chamadas: number;
    arquivos: number;
    ciclos: number;
    inalcancaveis: number;
    profundidadeMaxima: number;
    baldeacoes: number;
  };
  entradas: string[];
  funcoes: FuncaoAnalisada[];
  ciclos: string[][];
  inalcancaveis: string[];
  hotspots: { nome: string; arquivo: string; fanIn: number; fanOut: number; pontuacao: number }[];
  linhas: LinhaArquivo[];
  impacto?: Impacto;
  caminho?: { de: string; para: string; rota: string[] | null };
}

function ehTexto(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0;
}

/** Valida e normaliza a entrada. Lança Error com mensagem clara se inválida. */
export function validarGrafo(bruto: unknown): GrafoEntrada {
  if (typeof bruto !== "object" || bruto === null || Array.isArray(bruto)) {
    throw new Error("grafo inválido: esperado objeto { funcoes: [...], entradas: [...] }");
  }
  const g = bruto as Record<string, unknown>;
  if (!Array.isArray(g.funcoes) || g.funcoes.length === 0) {
    throw new Error("grafo inválido: 'funcoes' deve ser uma lista não vazia");
  }
  const funcoes: FuncaoEntrada[] = [];
  const vistos = new Set<string>();
  for (const item of g.funcoes) {
    if (typeof item !== "object" || item === null) {
      throw new Error("grafo inválido: cada função deve ser { nome, arquivo, chama }");
    }
    const f = item as Record<string, unknown>;
    if (!ehTexto(f.nome)) throw new Error("grafo inválido: função sem 'nome'");
    if (!ehTexto(f.arquivo)) throw new Error(`grafo inválido: função '${f.nome}' sem 'arquivo'`);
    if (!Array.isArray(f.chama) || !f.chama.every(ehTexto)) {
      throw new Error(`grafo inválido: 'chama' de '${f.nome}' deve ser lista de nomes`);
    }
    if (vistos.has(f.nome)) throw new Error(`grafo inválido: função duplicada '${f.nome}'`);
    vistos.add(f.nome);
    // deduplica chamadas preservando a ordem declarada
    funcoes.push({ nome: f.nome, arquivo: f.arquivo, chama: [...new Set(f.chama as string[])] });
  }
  const entradasBrutas = g.entradas === undefined ? [] : g.entradas;
  if (!Array.isArray(entradasBrutas) || !entradasBrutas.every(ehTexto)) {
    throw new Error("grafo inválido: 'entradas' deve ser lista de nomes de funções");
  }
  const entradas = [...new Set(entradasBrutas as string[])];
  const desconhecidas: string[] = [];
  for (const f of funcoes) {
    for (const alvo of f.chama) if (!vistos.has(alvo)) desconhecidas.push(`${f.nome} → ${alvo}`);
  }
  for (const e of entradas) if (!vistos.has(e)) desconhecidas.push(`entrada → ${e}`);
  if (desconhecidas.length > 0) {
    throw new Error(`referência desconhecida: ${desconhecidas.sort().join(", ")}`);
  }
  return { funcoes, entradas };
}

function adjacencias(g: GrafoEntrada): { sai: Map<string, string[]>; entra: Map<string, string[]> } {
  const sai = new Map<string, string[]>();
  const entra = new Map<string, string[]>();
  for (const f of g.funcoes) { sai.set(f.nome, [...f.chama]); entra.set(f.nome, []); }
  for (const f of g.funcoes) for (const alvo of f.chama) entra.get(alvo)!.push(f.nome);
  for (const lista of entra.values()) lista.sort();
  return { sai, entra };
}

/** Componentes fortemente conexos (Tarjan). Ciclo = SCC com >1 nó ou auto-chamada. */
export function ciclosDe(g: GrafoEntrada): string[][] {
  const { sai } = adjacencias(g);
  const indice = new Map<string, number>();
  const baixo = new Map<string, number>();
  const naPilha = new Set<string>();
  const pilha: string[] = [];
  const sccs: string[][] = [];
  let contador = 0;

  function visitar(v: string): void {
    indice.set(v, contador);
    baixo.set(v, contador);
    contador++;
    pilha.push(v);
    naPilha.add(v);
    for (const w of sai.get(v)!) {
      if (!indice.has(w)) {
        visitar(w);
        baixo.set(v, Math.min(baixo.get(v)!, baixo.get(w)!));
      } else if (naPilha.has(w)) {
        baixo.set(v, Math.min(baixo.get(v)!, indice.get(w)!));
      }
    }
    if (baixo.get(v) === indice.get(v)) {
      const comp: string[] = [];
      let w: string;
      do { w = pilha.pop()!; naPilha.delete(w); comp.push(w); } while (w !== v);
      sccs.push(comp.sort());
    }
  }
  for (const f of g.funcoes) if (!indice.has(f.nome)) visitar(f.nome);

  return sccs
    .filter((c) => c.length > 1 || sai.get(c[0])!.includes(c[0]))
    .sort((a, b) => a.join(",").localeCompare(b.join(",")));
}

/** Profundidade BFS (menor distância) a partir das entradas. */
export function profundidadesDe(g: GrafoEntrada): Map<string, number | null> {
  const { sai } = adjacencias(g);
  const prof = new Map<string, number | null>(g.funcoes.map((f) => [f.nome, null]));
  const fila: string[] = [];
  for (const e of g.entradas) { prof.set(e, 0); fila.push(e); }
  while (fila.length > 0) {
    const v = fila.shift()!;
    for (const w of sai.get(v)!) {
      if (prof.get(w) === null) { prof.set(w, prof.get(v)! + 1); fila.push(w); }
    }
  }
  return prof;
}

/** Impacto reverso: quem é afetado (transitivamente) se `alvo` mudar. */
export function impactoDe(g: GrafoEntrada, alvo: string): Impacto {
  const nomes = new Set(g.funcoes.map((f) => f.nome));
  if (!nomes.has(alvo)) throw new Error(`impacto: função desconhecida '${alvo}'`);
  const { entra } = adjacencias(g);
  const distancia = new Map<string, number>([[alvo, 0]]);
  const fila = [alvo];
  while (fila.length > 0) {
    const v = fila.shift()!;
    for (const quem of entra.get(v)!) {
      if (!distancia.has(quem)) { distancia.set(quem, distancia.get(v)! + 1); fila.push(quem); }
    }
  }
  const afetadas = [...distancia.entries()]
    .filter(([nome]) => nome !== alvo)
    .map(([nome, d]) => ({ nome, distancia: d }))
    .sort((a, b) => a.distancia - b.distancia || a.nome.localeCompare(b.nome));
  // volta em ciclo: algum afetado também é alcançável a partir do alvo
  const { sai } = adjacencias(g);
  const alcancaveis = new Set<string>();
  const pilha = [...sai.get(alvo)!];
  while (pilha.length > 0) {
    const v = pilha.pop()!;
    if (alcancaveis.has(v)) continue;
    alcancaveis.add(v);
    pilha.push(...sai.get(v)!);
  }
  return { alvo, afetadas, total: afetadas.length, voltaEmCiclo: alcancaveis.has(alvo) };
}

/** Menor caminho de chamadas de `de` até `para` (BFS), ou null se não há rota. */
export function caminhoEntre(g: GrafoEntrada, de: string, para: string): string[] | null {
  const nomes = new Set(g.funcoes.map((f) => f.nome));
  if (!nomes.has(de)) throw new Error(`caminho: função desconhecida '${de}'`);
  if (!nomes.has(para)) throw new Error(`caminho: função desconhecida '${para}'`);
  if (de === para) return [de];
  const { sai } = adjacencias(g);
  const pai = new Map<string, string>();
  const fila = [de];
  const vistos = new Set([de]);
  while (fila.length > 0) {
    const v = fila.shift()!;
    for (const w of sai.get(v)!) {
      if (vistos.has(w)) continue;
      vistos.add(w);
      pai.set(w, v);
      if (w === para) {
        const rota = [para];
        let atual = para;
        while (atual !== de) { atual = pai.get(atual)!; rota.unshift(atual); }
        return rota;
      }
      fila.push(w);
    }
  }
  return null;
}

export interface OpcoesAnalise {
  impacto?: string;
  caminho?: [string, string];
}

export function analisar(bruto: unknown, opcoes: OpcoesAnalise = {}): Analise {
  const g = validarGrafo(bruto);
  const { entra } = adjacencias(g);
  const ciclos = ciclosDe(g);
  const emCiclo = new Set(ciclos.flat());
  const prof = profundidadesDe(g);
  const arquivoDe = new Map(g.funcoes.map((f) => [f.nome, f.arquivo]));

  const funcoes: FuncaoAnalisada[] = g.funcoes.map((f) => ({
    nome: f.nome,
    arquivo: f.arquivo,
    chama: [...f.chama],
    chamadaPor: entra.get(f.nome)!,
    fanOut: f.chama.length,
    fanIn: entra.get(f.nome)!.length,
    profundidade: prof.get(f.nome) ?? null,
    emCiclo: emCiclo.has(f.nome),
    inalcancavel: prof.get(f.nome) === null,
  }));

  const porArquivo = new Map<string, LinhaArquivo>();
  for (const f of g.funcoes) {
    if (!porArquivo.has(f.arquivo)) {
      porArquivo.set(f.arquivo, { arquivo: f.arquivo, funcoes: [], chamadasInternas: 0, baldeacoes: 0 });
    }
    const linha = porArquivo.get(f.arquivo)!;
    linha.funcoes.push(f.nome);
    for (const alvo of f.chama) {
      if (arquivoDe.get(alvo) === f.arquivo) linha.chamadasInternas++;
      else linha.baldeacoes++;
    }
  }
  const linhas = [...porArquivo.values()].sort((a, b) => a.arquivo.localeCompare(b.arquivo));

  const hotspots = funcoes
    .map((f) => ({
      nome: f.nome, arquivo: f.arquivo, fanIn: f.fanIn, fanOut: f.fanOut,
      pontuacao: f.fanIn * 2 + f.fanOut,
    }))
    .sort((a, b) => b.pontuacao - a.pontuacao || b.fanIn - a.fanIn || a.nome.localeCompare(b.nome))
    .slice(0, 5);

  const profundidades = funcoes.map((f) => f.profundidade).filter((p): p is number => p !== null);

  const analise: Analise = {
    totais: {
      funcoes: funcoes.length,
      chamadas: funcoes.reduce((s, f) => s + f.fanOut, 0),
      arquivos: linhas.length,
      ciclos: ciclos.length,
      inalcancaveis: funcoes.filter((f) => f.inalcancavel).length,
      profundidadeMaxima: profundidades.length ? Math.max(...profundidades) : 0,
      baldeacoes: linhas.reduce((s, l) => s + l.baldeacoes, 0),
    },
    entradas: [...g.entradas],
    funcoes,
    ciclos,
    inalcancaveis: funcoes.filter((f) => f.inalcancavel).map((f) => f.nome).sort(),
    hotspots,
    linhas,
  };
  if (opcoes.impacto) analise.impacto = impactoDe(g, opcoes.impacto);
  if (opcoes.caminho) {
    const [de, para] = opcoes.caminho;
    analise.caminho = { de, para, rota: caminhoEntre(g, de, para) };
  }
  return analise;
}

export function resumoTexto(a: Analise): string {
  const t = a.totais;
  const linhas: string[] = [
    "ARA 797 — Grafo de Chamadas (quem chama quem)",
    `Funções: ${t.funcoes} · chamadas: ${t.chamadas} · arquivos/linhas: ${t.arquivos} · baldeações: ${t.baldeacoes}`,
    `Entradas: ${a.entradas.join(", ") || "(nenhuma)"} · profundidade máxima: ${t.profundidadeMaxima}`,
    "",
    "Linhas (arquivo = linha de ônibus, função = parada):",
  ];
  for (const l of a.linhas) {
    linhas.push(`  ${l.arquivo}: ${l.funcoes.join(" → ")} (internas ${l.chamadasInternas}, baldeações ${l.baldeacoes})`);
  }
  linhas.push("", "Paradas por profundidade:");
  const ordenadas = [...a.funcoes].sort((x, y) =>
    (x.profundidade ?? 999) - (y.profundidade ?? 999) || x.nome.localeCompare(y.nome));
  for (const f of ordenadas) {
    const prof = f.profundidade === null ? "inalcançável" : `prof. ${f.profundidade}`;
    const marcas = [f.emCiclo ? "em ciclo" : "", f.inalcancavel ? "sem ônibus" : ""].filter(Boolean).join(", ");
    linhas.push(`  ${f.nome} (${f.arquivo}) — ${prof}, fan-in ${f.fanIn}, fan-out ${f.fanOut}${marcas ? ` [${marcas}]` : ""}`);
  }
  linhas.push("", `Ciclos (${t.ciclos}):`);
  if (a.ciclos.length === 0) linhas.push("  nenhum — nenhuma linha gira em círculo");
  for (const c of a.ciclos) linhas.push(`  ${c.join(" ⇄ ")}`);
  linhas.push("", `Inalcançáveis (${t.inalcancaveis}): ${a.inalcancaveis.join(", ") || "nenhuma"}`);
  linhas.push("", "Hotspots (paradas mais movimentadas, pontuação = 2×fan-in + fan-out):");
  for (const h of a.hotspots) {
    linhas.push(`  ${h.nome} (${h.arquivo}) — fan-in ${h.fanIn}, fan-out ${h.fanOut}, ${h.pontuacao} pts`);
  }
  if (a.impacto) {
    linhas.push("", `Impacto de mudar ${a.impacto.alvo}: ${a.impacto.total} função(ões) afetada(s)` +
      (a.impacto.voltaEmCiclo ? " (e a mudança volta em ciclo até ela mesma)" : ""));
    for (const x of a.impacto.afetadas) linhas.push(`  ${x.nome} (distância ${x.distancia})`);
  }
  if (a.caminho) {
    linhas.push("", `Caminho ${a.caminho.de} → ${a.caminho.para}: ` +
      (a.caminho.rota ? a.caminho.rota.join(" → ") : "sem rota"));
  }
  return linhas.join("\n") + "\n";
}
