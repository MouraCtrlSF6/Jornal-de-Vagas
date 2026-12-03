# Jornal de Vagas

Busca de vagas pelo Codex no ambiente remoto, usando **Playwright MCP** para
navegação e **Gmail conectado** para envio. Início previsto: diariamente às
08:00, `America/Sao_Paulo`; o email sai ao término.

## Estado da implantação

**Agenda ativa:** diariamente às 08:00 America/Sao_Paulo, a partir de 04/12/2026.
A tarefa nova está associada ao ambiente Jornal-de-Vagas deste chat, em
`/workspace`. A agenda antiga foi pausada.

A nova publicação de rede foi aplicada à instância: internet pública liberada.
O Chromium precisa de escrita no banco NSS para ler corretamente os certificados
do proxy; o processo MCP deve receber a permissão descrita abaixo, sem desativar
a verificação HTTPS.

O código de avaliação, seleção, HTML e histórico inclui 19 testes Python e a
política de retry HTTP 503 possui sete testes unitários JavaScript. Há também
oito testes unitários de validação de alvo e integração MCP com portal fictício
e respostas HTTP controladas. A fila de melhorias e as pausas para revisão estão
em [Docs/implementation-queue.md](Docs/implementation-queue.md).
Na CWI, a aba Desenvolvimento foi interagida e cinco páginas de detalhes foram
lidas. O inventário inicial abriu os 39 portais: 28 apresentaram controles;
11 não apresentaram listagem utilizável. Mapas não validados continuam sinalizados
como observed_requires_review, login_observed ou listing_not_rendered.

O disparo agendado de validação chegou a este chat e acessou os arquivos e o
history.json no mesmo ambiente. Nessa execução, as 39 novas consultas retornaram
`upstream connect error / remote connection failure`. A cobertura completa foi
0/39; nenhuma descrição dessa execução estava disponível para pontuação.
Não se concluiu ausência de vagas nas empresas.

O email de 03/12/2026 foi enviado pelo Gmail com 0 vagas e aviso das 39 falhas,
com confirmação `1a23c6931e74880c`. O histórico foi gravado após a confirmação e
permanece vazio porque nenhuma vaga foi incluída. A falha de consulta permanece
distinta do sucesso de envio. Essa validação ocorreu antes da inclusão da
política de retry HTTP 503 descrita abaixo.

A preservação do arquivo foi observada no disparo da tarefa neste ambiente;
uma recriação da VM não foi simulada. O histórico continua exclusivamente local.

## Fontes e regras

- `empresas.json`: único cadastro de empresas e URLs.
- `Docs/experiencia-tecnologias.txt`: evidências e tempos, relidos a cada busca.
- `Docs/Resumes`: três currículos PDF, extraídos em memória por pdftotext.
- `Prompts/profile.md`: contexto complementar e precedência por campo.
- `Prompts/job-search.md`: instruções completas da execução do Codex.
- `Templates/job-digest.html`: template HTML utilizado.
- `history.json`: único histórico, local, sem importação do histórico antigo.

Estágio e tempo efetivo contam juntos como experiência profissional. Projetos
pessoais e estudos continuam separados. Não se inferem anos de uma tecnologia
a partir da duração de um emprego.

Vagas frontend/backend/full stack Pleno/Sênior; remotas com atuação do Brasil
ou híbridas na Região Metropolitana de Porto Alegre; publicação nos últimos
14 dias ou sem data; compatibilidade bruta >=60%; ainda não enviadas.

Escala por item: 1 / 0,75 / 0,5 / 0,25 / 0, conforme evidências. Médias por grupo:
obrigatórios 70%, desejáveis 15%, responsabilidades 15%. Redistribuição
proporcional de grupos ausentes. Sem itens, não há nota. Incompatibilidade
comprovada recebe zero e é apresentada, sem veto adicional à vaga. O cálculo
usa frações exatas para não arredondar o corte; apresentação com duas casas.

Um portal com falha não interrompe os demais. O email identifica empresas e
motivos e sinaliza consulta incompleta. Sem novas vagas, envia 0 vagas.
A única política de retry é a do HTTP 503 do documento principal, descrita abaixo.

## Dependências e MCP

Requer Python 3.11+, Node compatível com as versões fixadas no package-lock,
`pdftotext` e `/usr/bin/chromium`. As dependências JS estão fixadas:

```sh
npm ci --cache /tmp/jornal-npm-cache
```

`.codex/config.toml` registra o MCP para o workspace. Na automação, use a ponte
incluída para todas as interações: ela chama o mesmo servidor pelo SDK MCP e
aplica o retry em browser_navigate. Com o servidor do projeto em execução:

```sh
npm run mcp
```

No sandbox gerenciado, inicie esse processo com `exec_command` usando
`sandbox_permissions="with_additional_permissions"` e
`additional_permissions.file_system.write=["/home/agent/.pki/nssdb"]`.
O NSS precisa de escrita nesse banco mesmo para inicializar a leitura dos
certificados. Sem essa permissão, o Chromium pode informar
`ERR_CERT_AUTHORITY_INVALID` apesar do certificado já estar instalado.

Mantenha esse processo aberto. Em outra sessão:

```sh
node scripts/playwright_mcp.mjs tools
node scripts/playwright_mcp.mjs session
```

Na sessão persistente, envie uma linha JSON por chamada e mantenha a conexão
aberta entre ações:

```json
{"name":"browser_navigate","arguments":{"url":"https://cwi.com.br/talentos/oportunidades/"}}
{"name":"browser_snapshot","arguments":{}}
```

Consulte `tools` para os schemas da versão instalada. O MCP pode retornar
snapshots em arquivos dentro de `/tmp/jornal-playwright-output`; leia o caminho
retornado. O navegador usa o proxy herdado do ambiente, sem desativar TLS.
Os diretórios temporários ficam em /tmp. A porta MCP HTTP 8931 é local.

## Seletores de interação

A ponte valida o alvo de browser_click, browser_type e browser_select_option
antes da ação: a resolução MCP deve ser única e o elemento deve estar visível e
habilitado. Isso funciona com seletores Playwright e referências do snapshot.
Alvos ausentes, ambíguos, invisíveis ou desabilitados retornam erro sem executar
a ação. A sessão permanece aberta para remapear o controle pelo snapshot atual.

O inventário de controles inclui contexto de formulário/seção e um selector CSS
somente quando é único na página atual. Sem CSS único, use a referência exata do
snapshot. Não escolha o primeiro campo duplicado por posição. Botões de ícone
devem ser identificados pelo nome acessível observado. A validação aparece em
structuredContent.targetValidation e não significa que a busca foi aplicada.

## Retry HTTP 503

`navigateWithRetry(client, url)` abre a página pelo MCP e consulta o status do
documento principal. Em HTTP 503, aguarda 15 segundos e abre novamente a mesma
URL, incluindo parâmetros. Há no máximo três tentativas: uma inicial e duas
repetições. Isso acrescenta até 30 segundos de espera por navegação, além das
requisições. Browser, proxy e contexto são mantidos.

O helper é usado pela ponte em browser_navigate e pelo mapeador de portais.
Use browser_navigate para abrir listagens e detalhes. Para abas novas, crie a
aba sem URL e depois navegue pela ponte; operar um link diretamente por outra
ferramenta não passa pelo helper.

Ao receber um status diferente de 503, o helper encerra as repetições. Não há
retry para recursos secundários ou falhas de transporte MCP. Depois de três
respostas 503, o resultado sinaliza isError=true, e a execução segue com o
tratamento de falha de consulta já aprovado. O mapeador não sobrescreve o mapa
anterior nesse caso.

O retorno é `{result, status, attempts}`. O resultado MCP contém metadados em
`structuredContent.navigation`: status final, quantidade de tentativas, status e
duração de cada tentativa e tempo total. Esses dados não criam checkpoints ou
alteram o histórico de envios.

## Mapeamento dos portais

Com o MCP em execução e acesso liberado:

```sh
node scripts/map_portal.mjs cwi https://cwi.com.br/talentos/oportunidades/
```

O comando aceita somente uma empresa e URL cadastradas. Inventaria controles
visíveis reais, incluindo rótulos, IDs, opções e links, pelo browser_evaluate do
MCP. Salva a observação em portal-map.json com status observed_requires_review.

O Codex precisa revisar a página, confirmar que os resultados carregaram e
preencher `roles.search`, `roles.filters`, `roles.details` e `roles.pagination`
com os controles/locators observados. Use listas vazias quando o portal não
oferecer um desses controles; marque verified somente após validar o fluxo
real. Inventário de controles não comprova busca completa nem zero vagas.
Em mapas ainda não verificados, uma lista vazia também pode representar um
papel ainda não identificado; não presume ausência de controles na página.

## Avaliação e entrega

```sh
python scripts/job_digest.py profile
python scripts/job_digest.py prepare
python scripts/job_digest.py record
```

profile devolve as fontes completas e durações explícitas reconhecidas, somando
estágio e tempo efetivo. Campos sem duração interpretável permanecem disponíveis
no texto original para avaliação, sem estimativa automática.

prepare recebe a coleta por stdin, conforme o contrato em Prompts/job-search.md,
e devolve delivery com destinatário, assunto, HTML e vagas selecionadas.
Não envia email nem altera o histórico. Exige cobertura explícita de todas as
empresas e valida a escala das notas.

O agente envia o delivery pelo Gmail conectado, MIME `text/html`, UTF-8. Após
confirmação com ID, passa delivery, gmail_message_id e sent_at ao comando record.

O histórico contém sent_jobs com company_id, job_id, url, title, sent_at e
gmail_message_id. Deduplicação por empresa+ID ou empresa+URL quando não há ID.
Gravação por substituição atômica local. Vagas atualizadas não são reenviadas.
Não há reenvio automático, reconciliação ou armazenamento externo.

Destino: `lucassiyahoo.com.br@gmail.com`.
Assunto: `Jornal de Vagas - DD/MM/AAAA - x vagas encontradas`.

## Validação

```sh
npm test
# Com npm run mcp em outra sessão:
npm run test:mcp
```

Os testes Python cobrem fórmula, escala, redistribuição, corte bruto, janela,
ausência de data, senioridade, modalidade, estágio, histórico, HTML e falhas.
`npm test` também executa os testes unitários de retry: recuperação, limite,
espera de 15 segundos, preservação da URL e ausência de retry em outros erros.
Os testes substituem a espera real para verificar a política sem atrasar a suíte.
O teste MCP usa um portal fictício local na porta 8934, incluindo respostas
503→503→200, 503 persistente, 403 e falha 503 de recurso secundário. Também
confere os metadados pela ponte CLI. Não inclui vagas fictícias no histórico nem
envia email, e não substitui a consulta aos portais reais.

## Agenda e operação

A agenda usa o agendador do Codex e o prompt de Templates/template_agente.md,
com instruções completas em Prompts/job-search.md. Não há cron local ou agenda
auxiliar. A validação usou um disparo único temporário na própria tarefa, depois
restaurado para a recorrência diária às 08:00.

Cada execução deve verificar a página atual e completar os mapas disponíveis,
percorrer os resultados pertinentes e ler os detalhes antes de pontuar. O
inventário inicial não substitui essa navegação. Quando um portal falhar, a
execução continua com os demais e explicita a cobertura incompleta no email.

Se a plataforma recriar o workspace sem preservar history.json, informar o
bloqueio; não adotar armazenamento externo sem confirmação do usuário.
