# Agente

Execução sob demanda, sem servidor HTTP nem agendamento interno. A aplicação
executa `npm start --prefix collector`, acompanha seus logs e aguarda o evento
`close` do processo. Só então a classe Agent
avalia os PDFs e prepara o delivery pelo utilitário Python. A aplicação envia
o email, registra o ID confirmado e somente então limpa os PDFs atuais.

O adaptador `src/collection/collector-client.js` aceita código 0 com status
`completed` e código 1 com `incomplete`, capturando o caminho exato da linha
`Resultado: STATUS. CAMINHO`. Exige JSON válido, `finishedAt` e status coerente.
Silêncio nos logs não encerra a espera; não há timeout global nem segunda coleta.
Falha ao iniciar, encerramento por sinal ou resultado inválido interrompem o
fluxo antes do Codex e do envio, sem recorrer a relatórios antigos.

`Agent.evaluateJobs({ collectionReport, signal })` recebe o relatório já finalizado.
As instruções proíbem iniciar ou reiniciar o coletor. A aplicação também verifica
se o delivery pertence ao relatório desta execução antes de enviar o email.

## Dependências locais

Node 22.23.5, Python 3.11 ou superior, Poppler e as dependências do coletor.
O ambiente de produção é a imagem Linux; o caminho do CLI fixado nela é
/usr/local/bin/codex, versão 0.173.0. Os testes locais simulam o SDK.

```sh
npm ci --prefix agent
python -m venv agent/.venv
```

Ative agent/.venv no shell. No PowerShell:

```powershell
. ./agent/.venv/Scripts/Activate.ps1
python -m pip install -r agent/requirements.txt
npm test --prefix agent
```

No Linux, a ativação é `source agent/.venv/bin/activate`. O banco IANA vem do
pacote tzdata do sistema; requirements.txt fornece tzdata para Windows.

## Container

Copie agent/.env.example para agent/.env e preencha RESEND_API_KEY e EMAIL_FROM.
loadConfig carrega agent/.env automaticamente, independentemente do diretório
de execução. Variáveis já fornecidas pelo ambiente têm precedência. O arquivo
é opcional dentro da imagem: o script Docker fornece as variáveis com `--env-file`.
O Resend exige remetente em domínio verificado. O destinatário permanece
lucassiyahoo.com.br@gmail.com; assunto e HTML vêm do utilitário existente.

Na raiz do projeto:

```sh
sh agent/scripts/docker.sh build
sh agent/scripts/docker.sh create
sh agent/scripts/docker.sh login
sh agent/scripts/docker.sh check
sh agent/scripts/docker.sh start
```

Execute em um shell Linux com acesso ao Docker. Antes de criar o container,
instale o perfil autorizado no host:

```sh
sudo install -m 644 agent/docker/apparmor-jornal-de-vagas /etc/apparmor.d/jornal-de-vagas
sudo apparmor_parser -r /etc/apparmor.d/jornal-de-vagas
```

O login exige interação inicial e persiste no volume `jornal-de-vagas_codex-home`.
A rotina exige
autenticação ChatGPT e não configura chave de API OpenAI. O uso depende da
disponibilidade e dos limites do seu plano.

Na VPS Ubuntu, a imagem 0.3.1 e o perfil autorizado para executar o sandbox do
Codex estão descritos em [correção do sandbox](docker/sandbox-proposal.md).
O script `scripts/docker.sh` aplica o perfil validado; o host precisa do perfil
`docker/apparmor-jornal-de-vagas` carregado.

Persistência: bind mounts de agent/data, collector/pdfs e collector/results,
além do volume `jornal-de-vagas_codex-home`. JSONs e currículos não são removidos pelo cleanup.
O histórico existente deve permanecer em agent/data antes da primeira execução.
Sem histórico, o entrypoint inicializa um arquivo vazio; não substitui existente.
Na VPS Linux, os diretórios montados precisam permitir escrita pelo UID 1000
(usuário node da imagem). `create` cria os diretórios; quando executado como root,
ajusta o proprietário desses diretórios para UID/GID 1000, sem alterar os arquivos
existentes. Ele não substitui um container existente.

Para conferir o ambiente sem executar a rotina:

```sh
sh agent/scripts/docker.sh check
```

Build local validado em 04/12/2026, com os 65 testes aprovados dentro do container
sem acesso à rede: 27 Python, 14 JavaScript do agente, 13 unitários do coletor e
11 de navegador com Chromium e Xvfb. Também foram verificadas as versões Node
22.23.5, Codex CLI 0.173.0 e Python 3.11.2, a extração dos três currículos,
as permissões de escrita e a ausência de credenciais na imagem.
Essa validação não executa inferência do Codex, coleta real ou envio de email;
o login ChatGPT e a execução real da rotina são etapas separadas.

## SSH e ECR

`sh agent/scripts/docker.sh start` inicia o container já criado e retorna sem
aguardar o término da tarefa, assim como a Lambda. Consulte o resultado com
`docker logs jornal-de-vagas` e `docker inspect jornal-de-vagas`. O container
encerrado permanece disponível com logs e código de saída.

`JORNAL_IMAGE` é uma variável do shell e tem padrão `jornal-de-vagas:0.3.2`.
Para a imagem privada, autentique o Docker no ECR, faça o pull e exporte o endereço:

```sh
export JORNAL_IMAGE=987653905830.dkr.ecr.sa-east-1.amazonaws.com/jornal-de-vagas:0.3.2
docker pull "$JORNAL_IMAGE"
sudo env JORNAL_IMAGE="$JORNAL_IMAGE" JORNAL_RUNTIME_DIR=/opt/jornal-de-vagas \
  sh agent/scripts/docker.sh create
```

Com `JORNAL_RUNTIME_DIR=/opt/jornal-de-vagas`, o script usa `data`, `pdfs`,
`results` e `agent.env` já existentes nesse caminho, como na implantação atual.
Sem essa variável, usa `agent/data`, `collector/pdfs`, `collector/results` e
`agent/.env` do checkout. `JORNAL_CONTAINER` e `JORNAL_CODEX_VOLUME` permitem
outros nomes; os padrões são `jornal-de-vagas` e `jornal-de-vagas_codex-home`.
Use os mesmos valores ao criar, fazer login e verificar o container.
O comando `start` usa somente o nome.

O script não publica a imagem nem instala o agendamento. A Lambda continua
executando diretamente `sudo -n docker start jornal-de-vagas`; ela não depende
do checkout ou dos scripts na VPS.

## Utilitário

Execute da raiz `python3 agent/src/digest/job_digest.py COMANDO`, com JSON por stdin.
Comandos: profile, collection, prepare, record e cleanup.
record e cleanup recebem message_id; entradas e confirmações históricas com
gmail_message_id continuam aceitas. Novos registros usam message_id.
O cadastro é lido de collector/empresas.json e o histórico de agent/data/history.json.
Falhas de envio ou registro interrompem o fluxo antes da limpeza. Não há retries
adicionais, reenvio automático ou execução da coleta por iniciativa do serviço.
