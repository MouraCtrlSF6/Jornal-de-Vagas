# Coletor

Camada independente de agentes: Playwright SDK, Chromium com interface e
39 adaptadores registrados pelo cadastro único empresas.json.

## Preparação

Requer Node 22 ou superior. Na pasta collector:

```sh
npm ci
npx playwright install chromium
```

No Linux, instale as dependências do Chromium e Xvfb. O lançador usa Xvfb quando
DISPLAY está ausente; a imagem Docker já inclui esse ambiente. No Windows,
os testes usam a interface nativa do Chromium.

## Executar

Da raiz, use `npm start --prefix collector`. Dentro de collector:

```sh
npm start
npm start -- --companies insi,cwi
```

Opções existentes: --no-pdf, --timeout, --max-pages, --output, --reports e --channel.
Saídas padrão: pdfs/EMPRESA/RUN_ID/ e results/RUN_ID.json, relativas a collector.
Aguarde a última linha `Resultado: STATUS. CAMINHO_EXATO`.
Código 0 indica coleta concluída; 1, incompleta. Documentos já coletados são
preservados em falhas, inclusive de paginação.

A coleta filtra termos de desenvolvimento. Nível, modalidade, localização,
publicação e compatibilidade são avaliados posteriormente pelo agente.
A política de HTTP 503 permanece: três tentativas totais do documento principal,
com 15 segundos entre tentativas. Outros erros não recebem retry.

## Testes

```sh
npm test
npm run test:browser
```

Os testes de navegador usam páginas controladas e não consultam empresas reais.
Scripts de validação real continuam disponíveis em scripts/, mas não fazem
parte dos testes. inspect-pdfs.py requer Python, pypdf e Poppler.
