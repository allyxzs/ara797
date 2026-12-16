import { graficoSVG } from "./grafico.ts";
import { GRAFO_DEMO } from "./demo.ts";

// Página-objeto: o ponto de ônibus do bairro. Placa azul de ponto, quadro de
// linhas, mapa das linhas e o fiscal (formulário) que redesenha o trajeto.
export function paginaHTML(): string {
  const exemplo = JSON.stringify(GRAFO_DEMO, null, 2);
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 797 — Grafo de Chamadas · Ponto de ônibus do código</title>
<style>
  * { box-sizing: border-box; }
  body { margin:0; font-family: Verdana, Geneva, sans-serif; color:#263238;
    background:#f7f1de;
    background-image: repeating-linear-gradient(0deg, transparent, transparent 56px, #e7dcbd 56px, #e7dcbd 66px),
                      repeating-linear-gradient(90deg, transparent, transparent 56px, #e7dcbd 56px, #e7dcbd 66px); }
  header { display:flex; gap:18px; align-items:stretch; padding:22px 26px 6px; flex-wrap:wrap; }
  .placa { background:#17365d; color:#fff; border-radius:14px; padding:14px 22px;
    border:5px solid #ffd94d; box-shadow:0 4px 0 #0e2440; }
  .placa .ponto { color:#ffd94d; font-weight:bold; letter-spacing:2px; font-size:13px; }
  .placa h1 { margin:2px 0; font-size:30px; }
  .placa p { margin:0; font-size:14px; }
  .onibus { align-self:center; font-size:15px; background:#fff; border:3px solid #17365d;
    border-radius:12px; padding:10px 16px; max-width:430px; }
  .onibus b { color:#c0392b; }
  main { padding:14px 26px 30px; display:grid; gap:18px; }
  .quadro { background:#fffdf4; border:3px solid #17365d; border-radius:14px; padding:14px;
    box-shadow:0 4px 0 #d8cfae; overflow-x:auto; }
  .quadro h2 { margin:0 0 10px; font-size:17px; color:#17365d; }
  .quadro h2 span { background:#ffd94d; border-radius:6px; padding:1px 8px; }
  #mapa svg { max-width:none; }
  .duas { display:grid; grid-template-columns:1fr 1fr; gap:18px; }
  @media (max-width:900px){ .duas{grid-template-columns:1fr;} }
  textarea { width:100%; min-height:230px; font-family:ui-monospace, Menlo, monospace;
    font-size:12.5px; border:2px solid #b8ab84; border-radius:10px; padding:10px; background:#fff; }
  label { font-size:13px; font-weight:bold; color:#17365d; display:block; margin:10px 0 4px; }
  input { width:100%; padding:9px; border:2px solid #b8ab84; border-radius:10px; font-size:14px; }
  button { margin-top:14px; background:#c0392b; color:#fff; border:0; border-radius:999px;
    padding:12px 26px; font-size:16px; font-weight:bold; cursor:pointer; box-shadow:0 4px 0 #7e241a; }
  button:active { transform:translateY(3px); box-shadow:0 1px 0 #7e241a; }
  table { border-collapse:collapse; width:100%; font-size:13.5px; }
  th { background:#17365d; color:#ffd94d; text-align:left; padding:7px 9px; }
  td { padding:6px 9px; border-bottom:1px dashed #d8cfae; }
  .aviso { color:#c0392b; font-weight:bold; }
  .cinza { color:#9a917c; }
  footer { padding:0 26px 26px; font-size:12.5px; color:#6b6248; }
  code { background:#efe6c8; padding:1px 5px; border-radius:4px; }
</style>
</head>
<body>
<header>
  <div class="placa">
    <div class="ponto">PONTO DE ÔNIBUS · ARA 797</div>
    <h1>Grafo de Chamadas</h1>
    <p>Quem chama quem, linha por linha do seu código.</p>
  </div>
  <div class="onibus">🚌 Cada <b>arquivo é uma linha</b>, cada <b>função é uma parada</b> e
  chamada para outro arquivo é <b>baldeação</b>. Anel tracejado: a linha gira em ciclo.
  Parada com ✕: nenhum ônibus chega (inalcançável).</div>
</header>
<main>
  <section class="quadro">
    <h2><span>MAPA</span> Linhas e paradas</h2>
    <div id="mapa">${graficoSVG()}</div>
  </section>
  <div class="duas">
    <section class="quadro">
      <h2><span>FISCAL</span> Desenhar outro trajeto</h2>
      <label for="grafo">Grafo JSON — { funcoes: [{ nome, arquivo, chama }], entradas: [...] }</label>
      <textarea id="grafo">${exemplo}</textarea>
      <label for="impacto">Impacto: se esta parada mudar, quem sente? (opcional)</label>
      <input id="impacto" value="log">
      <button id="analisar" type="button">Analisar trajeto</button>
      <p id="erro" class="aviso"></p>
    </section>
    <section class="quadro">
      <h2><span>QUADRO</span> Horários e movimento</h2>
      <div id="resultado"><p class="cinza">Carregando a demo…</p></div>
    </section>
  </div>
</main>
<footer>ARA 797 roda só em <code>127.0.0.1:7970</code> — nenhum dado sai da máquina.
API: <code>GET /api/health</code> · <code>GET /api/demo</code> · <code>POST /api/analisar</code></footer>
<script>
var CORES = ["#c0392b","#1d6fb8","#1e8449","#d4850a","#7d3c98","#117a7a","#b03a5b","#5d6d2e"];
function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;");}
function desenhar(a){
  var maxProf = Math.max(a.totais.profundidadeMaxima, 1);
  var pos = {}, celula = {};
  a.linhas.forEach(function(linha, li){
    linha.funcoes.forEach(function(nome){
      var f = a.funcoes.filter(function(x){return x.nome===nome;})[0];
      var coluna = f.profundidade === null ? maxProf + 1 : f.profundidade;
      var chave = li + ":" + coluna, n = celula[chave] || 0; celula[chave] = n + 1;
      pos[nome] = { x: 210 + coluna * 132, y: 60 + li * 74 + (n===0?0:(n%2?-19:19)),
                    cor: CORES[li % CORES.length], arquivo: f.arquivo };
    });
  });
  var largura = 210 + (maxProf + 1) * 132 + 90, altura = 60 + a.linhas.length * 74 + 30;
  var s = '<svg xmlns="http://www.w3.org/2000/svg" width="'+largura+'" height="'+altura+'" font-family="Verdana,sans-serif">';
  s += '<rect width="'+largura+'" height="'+altura+'" fill="#f7f1de"/>';
  a.linhas.forEach(function(linha, li){
    var y = 60 + li * 74;
    s += '<rect x="14" y="'+(y-15)+'" width="150" height="30" rx="15" fill="'+CORES[li%CORES.length]+'"/>';
    s += '<text x="89" y="'+(y+5)+'" font-size="13" font-weight="bold" fill="#fff" text-anchor="middle">'+esc(linha.arquivo)+'</text>';
  });
  a.funcoes.forEach(function(f){
    var p = pos[f.nome];
    f.chama.forEach(function(alvo){
      var q = pos[alvo], baldeacao = q.arquivo !== f.arquivo, mx = (p.x+q.x)/2;
      s += '<path d="M '+p.x+' '+p.y+' C '+mx+' '+p.y+', '+mx+' '+q.y+', '+q.x+' '+q.y+'" fill="none" stroke="'+
        (baldeacao ? "#8a7f5c" : p.cor)+'" stroke-width="'+(baldeacao?2:5)+'"'+(baldeacao?' stroke-dasharray="6 5"':"")+'/>';
    });
  });
  a.funcoes.forEach(function(f){
    var p = pos[f.nome];
    if (f.emCiclo) s += '<circle cx="'+p.x+'" cy="'+p.y+'" r="17" fill="none" stroke="#c0392b" stroke-width="3" stroke-dasharray="5 4"/>';
    s += '<circle cx="'+p.x+'" cy="'+p.y+'" r="11" fill="'+(f.inalcancavel?"#d8d2c0":"#fff")+'" stroke="'+(f.inalcancavel?"#9a917c":p.cor)+'" stroke-width="5"/>';
    if (f.inalcancavel) s += '<path d="M '+(p.x-6)+' '+(p.y-6)+' L '+(p.x+6)+' '+(p.y+6)+' M '+(p.x+6)+' '+(p.y-6)+' L '+(p.x-6)+' '+(p.y+6)+'" stroke="#9a917c" stroke-width="3"/>';
    s += '<text x="'+p.x+'" y="'+(p.y+30)+'" font-size="11.5" font-weight="bold" text-anchor="middle" fill="'+(f.inalcancavel?"#9a917c":"#263238")+'">'+esc(f.nome)+'</text>';
  });
  document.getElementById("mapa").innerHTML = s + "</svg>";
}
function mostrar(a){
  desenhar(a);
  var h = "<p><b>"+a.totais.funcoes+"</b> paradas · <b>"+a.totais.chamadas+"</b> trajetos · <b>"+
    a.totais.baldeacoes+"</b> baldeações · profundidade máx. <b>"+a.totais.profundidadeMaxima+"</b></p>";
  h += "<table><tr><th>Parada movimentada</th><th>Linha</th><th>Chegam</th><th>Saem</th><th>Pontos</th></tr>";
  a.hotspots.forEach(function(x){ h += "<tr><td><b>"+esc(x.nome)+"</b></td><td>"+esc(x.arquivo)+"</td><td>"+x.fanIn+"</td><td>"+x.fanOut+"</td><td>"+x.pontuacao+"</td></tr>"; });
  h += "</table>";
  h += "<p class='aviso'>Ciclos: "+(a.ciclos.length ? a.ciclos.map(function(c){return c.join(" ⇄ ");}).join("; ") : "nenhum")+"</p>";
  h += "<p class='cinza'>Sem ônibus (inalcançáveis): "+(a.inalcancaveis.join(", ") || "nenhuma")+"</p>";
  if (a.impacto) h += "<p>Se <b>"+esc(a.impacto.alvo)+"</b> mudar, <b>"+a.impacto.total+"</b> parada(s) sentem: "+
    a.impacto.afetadas.map(function(x){return esc(x.nome)+" ("+x.distancia+")";}).join(", ")+"</p>";
  if (a.caminho) h += "<p>Rota "+esc(a.caminho.de)+" → "+esc(a.caminho.para)+": "+
    (a.caminho.rota ? a.caminho.rota.map(esc).join(" → ") : "sem rota")+"</p>";
  document.getElementById("resultado").innerHTML = h;
}
function analisar(){
  var erro = document.getElementById("erro"); erro.textContent = "";
  var corpo;
  try { corpo = JSON.parse(document.getElementById("grafo").value); }
  catch (e) { erro.textContent = "JSON inválido: " + e.message; return; }
  var impacto = document.getElementById("impacto").value.trim();
  if (impacto) corpo.impacto = impacto;
  fetch("/api/analisar", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(corpo) })
    .then(function(r){ return r.json().then(function(j){ if (!r.ok) throw new Error(j.erro || r.status); return j; }); })
    .then(mostrar)
    .catch(function(e){ erro.textContent = "Não deu para analisar: " + e.message; });
}
document.getElementById("analisar").addEventListener("click", analisar);
fetch("/api/demo").then(function(r){ return r.json(); }).then(mostrar);
</script>
</body>
</html>
`;
}
