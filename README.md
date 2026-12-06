# Jornal de Vagas — v0.3.0

Aplicação sob demanda, com duas camadas independentes:

- collector/: Playwright SDK e as 39 empresas de seu empresas.json.
- agent/: Codex SDK, avaliação dos PDFs, cálculo, email, histórico e limpeza.

```text
SSH → container → aplicação dispara e aguarda coletor → relatório final + PDFs/JSONs
    → agente avalia → utilitário calcula notas e prepara HTML
    → serviço envia email → registro → limpeza dos PDFs → encerramento
```

O agente lê agent/src/codex/prompts/job-search.md. As fontes do candidato estão
em agent/docs/, o template em agent/email/template/job-digest.html e o histórico
em agent/data/history.json. O cadastro único permanece no coletor.

A aplicação acompanha uma única coleta até o processo encerrar, sem timeout
global ou reinício automático. Somente após validar a linha final e o relatório
com `finishedAt` chama o Codex para avaliar essa execução. Coletas incompletas
com relatório final podem ser avaliadas; falhas sem relatório interrompem o fluxo.

O agendamento fica fora da aplicação. O EventBridge Scheduler chama a Lambda
`jornal-de-vagas-start` diariamente às 07:00 GMT-3. Ela inicia por SSH o container
`jornal-de-vagas` na instância Lightsail `Bots` e encerra; a tarefa continua na VPS.
Os recursos implantados e a configuração estão registrados em `agent/aws/`.

## Preparação

Consulte [agente](agent/README.md) e [coletor](collector/README.md). A imagem única
está em agent/docker/Dockerfile. O script `agent/scripts/docker.sh` concentra
build, criação, login, verificação e início do container, usando a mesma configuração
localmente e na VPS. Login Codex e credenciais de email são configurados na execução,
fora da imagem.

## Validação

Com o ambiente Python do agente ativo:

```sh
npm test --prefix agent
npm test --prefix collector
npm run test:browser --prefix collector
```

Testes usam arquivos temporários, SDK e email simulados e páginas controladas.
Não enviam emails, não consultam portais reais nem alteram o histórico real.
O build e os testes dentro do container dependem do Docker Linux operacional.
No Windows, configure WSL2 e virtualização antes de construir a imagem.

Artefatos antigos na raiz são preservados. Novas execuções usam collector/pdfs/
e collector/results/. Não mova ou reescreva relatórios antigos automaticamente:
eles podem conter caminhos absolutos para seus documentos.
