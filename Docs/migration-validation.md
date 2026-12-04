# Validação da migração SDK — 04/12/2026

Validação com Chromium com interface no ambiente remoto, sem MCP, envio de email ou alteração do histórico real.

## Testes locais

- 25 testes Python e 13 testes unitários JavaScript aprovados.
- 11 testes de navegador aprovados, incluindo paginação e PDF.
- Conteúdo exato dos commits verificado separadamente antes de cada commit.
- Coleta de produção em Insi e CWI: 19 + 5 vagas, 24 PDFs, nenhuma falha.
- Extração de texto dos PDFs gerados e inspeção visual de amostra da CWI realizadas.

## Rodada das 39 empresas

Fonte local: `results/validation-2026-12-04_20261204T033028442Z.json`.
Início: 04/12/2026 às 00:30:28. Fim: 04/12/2026 às 00:52:50 (America/Sao_Paulo).
39 empresas processadas: **12 completed e 27 incomplete**. Foram coletadas 683 candidatas e gerados 9 PDFs de amostra.
Os números de vagas são entradas para avaliação, não vagas aprovadas por compatibilidade. A validação gera uma amostra por portal; a produção gera todos os PDFs únicos.
Os estados abaixo são os registrados pelo coletor. Falhas de acesso/carregamento não comprovam ausência de vagas.

| Empresa | Estado | Candidatas | PDFs de amostra | Falhas observadas |
| --- | --- | ---: | ---: | --- |
| Insi | completed | 19 | 1 | — |
| CWI Software | completed | 5 | 1 | — |
| SKA | completed | 0 | 0 | — |
| Altus Sistemas de Automação | completed | 0 | 0 | — |
| SAP | completed | 2 | 1 | — |
| CI&T | completed | 37 | 1 | — |
| TELUS Digital | completed | 9 | 2 | — |
| V4 Company | completed | 0 | 0 | — |
| GVdasa | completed | 0 | 0 | — |
| Sicredi | completed | 5 | 1 | — |
| iFood | incomplete | 0 | 0 | portal: HTTP 403: https://carreiras.ifood.com.br/jobs/ (1 tentativa(s)) |
| GitLab | completed | 0 | 0 | — |
| GitHub | incomplete | 0 | 0 | portal: HTTP 403: https://www.github.careers/careers-home/jobs (1 tentativa(s)) |
| Meta Platforms | completed | 221 | 1 | — |
| NVIDIA | incomplete | 13 | 1 | search: pagination_stalled: página repetida |
| Amazon | incomplete | 372 | 0 | search: page.waitForFunction: Timeout 15000ms exceeded.; pdf: HTTP 503: https://www.amazon.jobs/en/jobs/10620689/senior-software-development-engineer-aws-messaging-aws-messaging (3 tentativa(s)) |
| Google | incomplete | 0 | 0 | portal: HTTP 503: https://www.google.com/about/careers/applications/jobs/results/ (3 tentativa(s)) |
| Microsoft | incomplete | 0 | 0 | portal: HTTP 503: https://apply.careers.microsoft.com/careers (3 tentativa(s)) |
| Atlassian | incomplete | 0 | 0 | portal: HTTP 503: https://www.atlassian.com/company/careers/all-jobs (3 tentativa(s)) |
| Bird / MessageBird | incomplete | 0 | 0 | portal: HTTP 503: https://bird.com/careers (3 tentativa(s)) |
| Turing | incomplete | 0 | 0 | portal: HTTP 503: https://work.turing.com/jobs (3 tentativa(s)) |
| X-Team | incomplete | 0 | 0 | portal: HTTP 503: https://jobs.x-team.com/ (3 tentativa(s)) |
| BairesDev | incomplete | 0 | 0 | portal: HTTP 503: https://talent.bairesdev.com/ (3 tentativa(s)) |
| Encora | incomplete | 0 | 0 | portal: HTTP 503: https://careers.coforge.com/coforge/ (3 tentativa(s)) |
| Howdy | incomplete | 0 | 0 | portal: HTTP 503: https://www.howdylatam.com/careers (3 tentativa(s)) |
| Arc.dev | incomplete | 0 | 0 | portal: HTTP 503: https://arc.dev/remote-jobs (3 tentativa(s)) |
| Revelo | incomplete | 0 | 0 | portal: HTTP 503: https://app.careers.revelo.com/ (3 tentativa(s)) |
| TECLA | incomplete | 0 | 0 | portal: HTTP 503: https://app.tecla.io/jobs (3 tentativa(s)) |
| Booking.com | incomplete | 0 | 0 | portal: HTTP 503: https://jobs.booking.com/booking/jobs (3 tentativa(s)) |
| Spotify | incomplete | 0 | 0 | portal: HTTP 503: https://www.lifeatspotify.com/jobs (3 tentativa(s)) |
| Supercell | incomplete | 0 | 0 | portal: HTTP 503: https://supercell.com/en/careers/ (3 tentativa(s)) |
| trivago | incomplete | 0 | 0 | portal: HTTP 503: https://careers.trivago.com/jobs/ (3 tentativa(s)) |
| Miro | incomplete | 0 | 0 | portal: HTTP 503: https://miro.com/careers/open-positions/ (3 tentativa(s)) |
| Revolut | incomplete | 0 | 0 | portal: HTTP 503: https://www.revolut.com/careers/team/engineering/ (3 tentativa(s)) |
| Capgemini | incomplete | 0 | 0 | portal: HTTP 503: https://www.capgemini.com/careers/join-capgemini/job-search/ (3 tentativa(s)) |
| Accenture | incomplete | 0 | 0 | portal: HTTP 503: https://www.accenture.com/br-pt/careers/jobsearch (3 tentativa(s)) |
| Atos / Eviden | incomplete | 0 | 0 | portal: HTTP 503: https://jobs.atos.net/ (3 tentativa(s)) |
| Nortal | incomplete | 0 | 0 | portal: HTTP 503: https://careers.nortal.com/open-positions/ (3 tentativa(s)) |
| PrimeIT | incomplete | 0 | 0 | portal: HTTP 503: https://www.primeit.pt/pt/carreiras (3 tentativa(s)) |

Foram registrados 24 erros HTTP 503, dois HTTP 403, uma paginação sem progresso e um timeout na paginação. Uma empresa pode ter mais de um erro.

O SDK aplicou o limite de três tentativas nos HTTP 503. Não foram adicionadas novas políticas de recuperação, fontes alternativas ou contornos de bloqueio.

Os relatórios e JSONs individuais permanecem em disco, fora do versionamento. Os PDFs de teste foram preservados: não houve envio confirmado para autorizar a limpeza. Na rotina diária, cleanup só remove os PDFs da execução após Gmail confirmado e record concluído.
