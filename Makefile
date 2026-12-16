.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara797 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara797 demo

grafico:
	./bin/ara797 grafico > assets/grafico.svg

serve:
	./bin/ara797 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara797 grafico > /tmp/ara797-grafico-check.svg
	diff assets/grafico.svg /tmp/ara797-grafico-check.svg
	./bin/ara797 demo > /dev/null
	./bin/ara797 analisar exemplo/grafo.json --impacto log > /dev/null

clean:
	rm -rf node_modules dist
