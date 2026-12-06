Jornal de Vagas/
├── AGENTS.md                           # Instruções gerais e responsabilidades das camadas.
├── SKILL.md                            # Instruções existentes para commits.
├── README.md                           # Visão geral e execução da aplicação.
├── .gitignore                          # Exclusões de arquivos locais e gerados.
├── .dockerignore                       # Exclusões do contexto de build da imagem.
│
├── Docs/                               # Documentação de planejamento existente.
│   ├── Estutura.md
│   ├── Primeira Considerações.md
│   ├── implementation-queue.md
│   └── migration-validation.md
│
├── Templates/
│   └── template_agente.md              # Modelo existente; atualizar referências ao novo fluxo.
│
├── agent/
│   ├── package.json                    # Dependências e comandos da camada do agente.
│   ├── package-lock.json               # Versões fixadas das dependências.
│   ├── .env.example                    # Exemplo de configuração, sem credenciais.
│   ├── README.md                       # Preparação, login e execução local ou por SSH.
│   │
│   ├── data/
│   │   └── history.json                # Histórico persistente de envios confirmados.
│   │
│   ├── docs/
│   │   ├── profile.md                  # Instruções e informações do perfil.
│   │   ├── experiencia-tecnologias.txt # Evidências de experiência por tecnologia.
│   │   └── Resumes/
│   │       ├── Currículo.pdf
│   │       ├── Resume.pdf
│   │       └── Resume_Coders.pdf
│   │
│   ├── email/
│   │   └── template/
│   │       └── job-digest.html          # Template HTML existente do jornal.
│   │
│   ├── src/
│   │   ├── main.js                     # Entrada por comando; executa a rotina e encerra.
│   │   ├── config.js                   # Configuração da aplicação e do serviço de email.
│   │   ├── run-jornal.js               # Aguarda coleta, chama Agent; envia, registra e limpa.
│   │   ├── collection/
│   │   │   └── collector-client.js     # Executa o coletor e valida o relatório após close.
│   │   │
│   │   ├── codex/
│   │   │   ├── agent.js                # Classe Agent: configura Codex e coordena a avaliação.
│   │   │   ├── instructions.js         # Carrega as instruções da rotina.
│   │   │   ├── assessment.schema.json  # Contrato estruturado da resposta do agente.
│   │   │   ├── prompts/
│   │   │   │   └── job-search.md       # Avalia a coleta já encerrada e prepara delivery.
│   │   │   └── utils/
│   │   │       └── path-resolver.js    # Classe PathResolver: projectRoot() e codexPath().
│   │   │
│   │   ├── digest/
│   │   │   ├── job_digest.py           # Perfil, relatório, notas, HTML, histórico e limpeza.
│   │   │   └── digest-client.js        # Integra a aplicação Node aos comandos do utilitário.
│   │   │
│   │   └── email/
│   │       └── email-service.js        # Envia o HTML pelo provedor e retorna o ID do envio.
│   │
│   ├── scripts/
│   │   └── docker.sh                   # Build, criação, login, verificação e início via Docker.
│   │
│   ├── docker/
│   │   ├── Dockerfile                  # Imagem única contendo agente, coletor e dependências.
│   │   ├── apparmor-jornal-de-vagas     # Perfil nomeado para user namespaces do Codex.
│   │   ├── sandbox-proposal.md          # Configuração autorizada e validação do sandbox.
│   │   └── entrypoint.sh               # Inicializa o ambiente e executa o comando solicitado.
│   │
│   └── tests/
│       ├── agent.test.js               # Integração simulada com SDK e validação da resposta.
│       ├── collector-client.test.js    # Espera, logs, relatório final e falhas do processo.
│       ├── run-jornal.test.js         # Fluxo de avaliação, envio, registro e limpeza.
│       ├── email-service.test.js       # Envio e falhas com provedor simulado.
│       ├── test_collection.py          # Testes existentes do adaptador de relatórios e limpeza.
│       └── test_job_digest.py          # Testes existentes de critérios, notas, HTML e histórico.
│
└── collector/
    ├── package.json                    # Dependências e comandos próprios do coletor.
    ├── package-lock.json               # Versões fixadas das dependências.
    ├── index.js                        # Entrada e opções de execução do coletor.
    ├── empresas.json                   # Cadastro único das empresas.
    ├── playwright.config.js            # Configuração dos testes de navegador.
    │
    ├── src/
    │   ├── browser-utils.js            # Navegação, carregamento e paginação.
    │   ├── criteria.js                 # Termos e critérios utilizados pela coleta.
    │   ├── details.js                  # Leitura e disponibilidade dos detalhes das vagas.
    │   ├── identity.js                 # Identificação e deduplicação das vagas.
    │   ├── job-journal.js              # Geração dos PDFs e metadados.
    │   ├── portal.js                   # Comportamento comum dos portais.
    │   ├── portal-filters.js           # Filtros aplicados nos portais.
    │   ├── run.js                      # Execução da coleta e geração do relatório.
    │   ├── runtime.js                  # Chromium, proxy e display Xvfb.
    │   │
    │   └── companies/                  # Adaptadores existentes, preservados.
    │       ├── index.js
    │       ├── accenture.js
    │       ├── altus.js
    │       ├── amazon.js
    │       ├── arc.js
    │       ├── atlassian.js
    │       ├── atos-eviden.js
    │       ├── bairesdev.js
    │       ├── bird.js
    │       ├── booking.js
    │       ├── capgemini.js
    │       ├── ciandt.js
    │       ├── cwi.js
    │       ├── encora.js
    │       ├── github.js
    │       ├── gitlab.js
    │       ├── google.js
    │       ├── gvdasa.js
    │       ├── howdy.js
    │       ├── ifood.js
    │       ├── insi.js
    │       ├── meta.js
    │       ├── microsoft.js
    │       ├── miro.js
    │       ├── nortal.js
    │       ├── nvidia.js
    │       ├── primeit.js
    │       ├── revelo.js
    │       ├── revolut.js
    │       ├── sap.js
    │       ├── sicredi.js
    │       ├── ska.js
    │       ├── spotify.js
    │       ├── supercell.js
    │       ├── tecla.js
    │       ├── telus.js
    │       ├── trivago.js
    │       ├── turing.js
    │       ├── v4.js
    │       └── xteam.js
    │
    ├── scripts/
    │   ├── collect.mjs                 # Inicia a coleta com preparação do display.
    │   ├── test_browser.mjs            # Executa os testes de navegador.
    │   ├── validate-portals.js         # Validação dos portais reais.
    │   ├── summarize-validation.js     # Consolidação dos resultados de validação.
    │   └── inspect-pdfs.py             # Inspeção dos PDFs gerados na validação.
    │
    ├── tests/
    │   ├── unit/
    │   │   ├── collector.test.js
    │   │   └── navigation.test.js
    │   └── browser/
    │       └── collector.spec.js
    │
    ├── pdfs/                           # PDFs e JSONs individuais gerados por execução.
    └── results/                        # Relatórios JSON das execuções.
