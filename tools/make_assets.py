#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif do ARA 797 (mapa de linhas de ônibus)."""
import math
import os

from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.join(os.path.dirname(__file__), "..")
ASSETS = os.path.join(RAIZ, "assets")

CREME = (247, 241, 222)
RUA = (231, 220, 189)
AZUL = (23, 54, 93)
AMARELO = (255, 217, 77)
TINTA = (38, 50, 56)
CINZA = (154, 145, 124)

LINHAS = [
    ("api.ts", (192, 57, 43), [("rotear", 330), ("autenticar", 560)]),
    ("pedidos.ts", (29, 111, 184), [("listarPedidos", 330), ("criarPedido", 520), ("salvarPedido", 730), ("auditar", 920)]),
    ("fila.ts", (30, 132, 73), [("notificar", 520), ("enfileirar", 720), ("processarFila", 920)]),
    ("util.ts", (212, 133, 10), [("formatar", 560), ("log", 760)]),
    ("legado.ts", CINZA, [("legadoImportar", 920)]),
]


def fonte(tamanho, negrito=False):
    nome = "DejaVuSans-Bold.ttf" if negrito else "DejaVuSans.ttf"
    for pasta in ("/usr/share/fonts/truetype/dejavu/", "/usr/share/fonts/"):
        caminho = os.path.join(pasta, nome)
        if os.path.exists(caminho):
            return ImageFont.truetype(caminho, tamanho)
    return ImageFont.load_default()


def fundo(w, h):
    img = Image.new("RGB", (w, h), CREME)
    d = ImageDraw.Draw(img)
    for x in range(0, w, 66):
        d.rectangle([x, 0, x + 10, h], fill=RUA)
    for y in range(0, h, 66):
        d.rectangle([0, y, w, y + 10], fill=RUA)
    return img, d


def onibus(d, cx, cy, escala=1.0):
    w, h = 104 * escala, 58 * escala
    x0, y0 = cx - w / 2, cy - h / 2
    d.rounded_rectangle([x0, y0, x0 + w, y0 + h], radius=12 * escala, fill=AZUL)
    d.rounded_rectangle([x0 + 10 * escala, y0 + 10 * escala, x0 + w - 10 * escala, y0 + 34 * escala],
                        radius=5 * escala, fill=(191, 227, 242))
    d.rounded_rectangle([x0 + 10 * escala, y0 + 40 * escala, x0 + w - 10 * escala, y0 + 48 * escala],
                        radius=4 * escala, fill=AMARELO)
    d.text((cx, y0 + 22 * escala), "797", font=fonte(int(17 * escala), True), fill=AZUL, anchor="mm")
    for dx in (-28, 28):
        d.ellipse([cx + dx * escala - 11 * escala, cy + h / 2 - 11 * escala,
                   cx + dx * escala + 11 * escala, cy + h / 2 + 11 * escala], fill=TINTA)
        d.ellipse([cx + dx * escala - 5 * escala, cy + h / 2 - 5 * escala,
                   cx + dx * escala + 5 * escala, cy + h / 2 + 5 * escala], fill=(207, 216, 220))


def parada(d, x, y, cor, nome, acesa=True, ciclo=False, morta=False):
    if ciclo:
        for ang in range(0, 360, 24):
            a1, a2 = math.radians(ang), math.radians(ang + 13)
            d.arc([x - 24, y - 24, x + 24, y + 24], math.degrees(a1), math.degrees(a2),
                  fill=(192, 57, 43), width=4)
    d.ellipse([x - 14, y - 14, x + 14, y + 14],
              fill=AMARELO if acesa and not morta else (216, 210, 192) if morta else (255, 255, 255),
              outline=CINZA if morta else cor, width=6)
    if morta:
        d.line([x - 7, y - 7, x + 7, y + 7], fill=CINZA, width=4)
        d.line([x + 7, y - 7, x - 7, y + 7], fill=CINZA, width=4)
    d.text((x, y + 26), nome, font=fonte(15, True), fill=CINZA if morta else TINTA, anchor="ma")


def print_png():
    w, h = 1200, 760
    img, d = fundo(w, h)
    # placa do ponto
    d.rounded_rectangle([28, 24, 640, 116], radius=14, fill=AZUL, outline=AMARELO, width=5)
    d.text((50, 40), "PONTO DE ÔNIBUS · ARA 797", font=fonte(16, True), fill=AMARELO)
    d.text((50, 62), "Grafo de Chamadas", font=fonte(34, True), fill=(255, 255, 255))
    onibus(d, 920, 72, 1.15)
    # linhas e paradas
    ys = {}
    for i, (arquivo, cor, paradas) in enumerate(LINHAS):
        y = 190 + i * 104
        ys[arquivo] = y
        d.rounded_rectangle([28, y - 20, 218, y + 20], radius=20, fill=cor)
        d.text((123, y), arquivo, font=fonte(17, True), fill=(255, 255, 255), anchor="mm")
        xs = [x for _, x in paradas]
        d.line([240, y, max(xs) + 60, y], fill=cor, width=9)
    # baldeações tracejadas
    for (x1, y1, x2, y2) in [(560, ys["api.ts"], 760, ys["util.ts"]),
                             (730, ys["pedidos.ts"], 760, ys["util.ts"]),
                             (520, ys["pedidos.ts"], 520, ys["fila.ts"]),
                             (920, ys["fila.ts"], 520, ys["fila.ts"])]:
        passos = 26
        for i in range(passos):
            if i % 2 == 0:
                t1, t2 = i / passos, (i + 1) / passos
                d.line([x1 + (x2 - x1) * t1, y1 + (y2 - y1) * t1,
                        x1 + (x2 - x1) * t2, y1 + (y2 - y1) * t2], fill=(138, 127, 92), width=3)
    for arquivo, cor, paradas in LINHAS:
        for nome, x in paradas:
            parada(d, x, ys[arquivo], cor, nome,
                   ciclo=arquivo == "fila.ts", morta=arquivo == "legado.ts")
    # quadro de horários
    d.rounded_rectangle([28, 692, 1172, 738], radius=10, fill=(255, 255, 255), outline=AZUL, width=3)
    d.text((48, 715), "16 paradas · 23 trajetos · 16 baldeações · ciclo: enfileirar ⇄ notificar ⇄ processarFila · sem ônibus: legadoImportar",
           font=fonte(16, True), fill=TINTA, anchor="lm")
    img.save(os.path.join(ASSETS, "print.png"))


def demo_gif():
    w, h = 900, 540
    # rota do ônibus: main -> rotear -> criarPedido -> notificar -> enfileirar -> processarFila
    rota = [("main", 130, 130), ("rotear", 330, 130), ("criarPedido", 520, 250),
            ("notificar", 520, 370), ("enfileirar", 700, 370), ("processarFila", 820, 370)]
    cores = [(192, 57, 43), (192, 57, 43), (29, 111, 184), (30, 132, 73), (30, 132, 73), (30, 132, 73)]
    quadros = []
    total = 30
    for quadro in range(total):
        img, d = fundo(w, h)
        d.rounded_rectangle([24, 20, 560, 84], radius=12, fill=AZUL, outline=AMARELO, width=4)
        d.text((42, 34), "ARA 797 · quem chama quem", font=fonte(24, True), fill=(255, 255, 255))
        d.text((42, 62), "o ônibus segue as chamadas; parada acesa = visitada", font=fonte(14), fill=AMARELO)
        # trajeto
        for i in range(len(rota) - 1):
            d.line([rota[i][1], rota[i][2], rota[i + 1][1], rota[i + 1][2]], fill=cores[i + 1], width=9)
        # posição do ônibus ao longo da rota
        progresso = quadro / (total - 1) * (len(rota) - 1)
        trecho = min(int(progresso), len(rota) - 2)
        t = progresso - trecho
        bx = rota[trecho][1] + (rota[trecho + 1][1] - rota[trecho][1]) * t
        by = rota[trecho][2] + (rota[trecho + 1][2] - rota[trecho][2]) * t
        for i, (nome, x, y) in enumerate(rota):
            parada(d, x, y, cores[i], nome, acesa=progresso >= i - 0.05,
                   ciclo=i >= 3 and quadro > total * 0.55)
        onibus(d, bx, by - 52, 0.8)
        if quadro > total * 0.7:
            d.rounded_rectangle([24, 462, 876, 516], radius=10, fill=(255, 255, 255), outline=(192, 57, 43), width=3)
            d.text((44, 489), "⚠ ciclo detectado: notificar ⇄ enfileirar ⇄ processarFila — a linha gira em círculo",
                   font=fonte(17, True), fill=(192, 57, 43), anchor="lm")
        quadros.append(img)
    quadros[0].save(os.path.join(ASSETS, "demo.gif"), save_all=True,
                    append_images=quadros[1:], duration=110, loop=0)


if __name__ == "__main__":
    os.makedirs(ASSETS, exist_ok=True)
    print_png()
    demo_gif()
    print("assets gerados: print.png, demo.gif")
