# Changelog

## 1.0.0 — 2026-12-16

- Grafo de chamadas a partir de JSON `{ funcoes, entradas }`: adjacência, fan-in/fan-out.
- Ciclos por componentes fortemente conexos (Tarjan), profundidade BFS e inalcançáveis.
- Impacto reverso (quem é afetado ao mudar uma função), hotspots e menor caminho entre funções.
- Interface mapa de linhas de ônibus (arquivo = linha, função = parada, baldeação entre arquivos) em 127.0.0.1:7970, CLI e API JSON.
