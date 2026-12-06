# Correção do sandbox — autorizada e implantada em 04/12/2026

O container original usa Codex 0.173.0 com `sandboxMode: workspace-write`.
Na VPS, `unshare -Ur true` falha com `Operation not permitted` dentro da imagem.
O host permite user namespaces, mas o container usa seccomp e `docker-default`
do AppArmor. O Codex falha no Bubblewrap antes de executar o primeiro comando.

O `Dockerfile` principal e `../scripts/docker.sh` implementam o
perfil descrito em https://github.com/openai/codex/pull/17547: Bubblewrap setuid,
capabilities para montar o sandbox interno e perfis externos seccomp/AppArmor
relaxados somente nesse container. O sandbox `workspace-write` do Codex permanece.

No Ubuntu 24.04 da VPS, `apparmor=unconfined` ainda acionava o perfil
`unprivileged_userns`, que negava `setpcap` e escrita em `uid_map`. O arquivo
`apparmor-jornal-de-vagas` cria um perfil nomeado com `flags=(unconfined)` e
`userns,`, selecionado explicitamente pelo Docker só para este container.
Ele foi instalado em `/etc/apparmor.d/jornal-de-vagas` e carregado com
`sudo apparmor_parser -r /etc/apparmor.d/jornal-de-vagas`.

Isso reduz a proteção externa do Docker e amplia os privilégios disponíveis no
container, especialmente com `SYS_ADMIN` e o executável setuid. Não modifica
os controles globais da VPS nem o container Tracker. O perfil não usa modo
`privileged` nem monta o socket Docker.

A autorização foi concedida antes dos testes e da implantação. A imagem privada
publicada é `987653905830.dkr.ecr.sa-east-1.amazonaws.com/jornal-de-vagas:0.3.1`,
digest `sha256:62e0501c518cb17fb67b70f87f71b69407e70de2c4a477477689e42ecb3ee589`.
O container `jornal-de-vagas` foi recriado; o anterior e seus logs continuam em
`jornal-de-vagas-before-sandbox-20261204`.

Validação na VPS: leitura do prompt e escrita no workspace passaram; escrita em
`/home/node` foi bloqueada pelo sandbox, embora permitida fora dele. Os 65 testes
passaram dentro do sandbox com rede externa desativada: 27 Python, 14 JavaScript
do agente, 13 unitários do coletor e 11 de Chromium. O ambiente Python foi ativado
por um venv temporário com `--without-pip --system-site-packages`.
O login continua `Logged in using ChatGPT`; o hash do histórico não mudou.
`kernel.apparmor_restrict_unprivileged_userns` continua em `1`.
A validação não executou a busca real nem enviou email.

Para reproduzir o build, use `sh agent/scripts/docker.sh build`. O Dockerfile
principal inclui Bubblewrap setuid, sem depender de uma imagem base anterior
do projeto. `JORNAL_IMAGE`, exportada no shell, identifica a imagem de saída
(padrão `jornal-de-vagas:0.3.1`). Criação, login e verificação reutilizam a mesma
configuração no script. O perfil AppArmor deve estar instalado no host Docker.
A imagem publicada continua com o digest histórico acima; esta consolidação
dos scripts não substituiu a imagem nem o container da VPS.

A Lambda permanece usando `validate_only`: `{"validate_only":true}` apenas
consulta o container; `{"validate_only":false}` ou `{}` iniciam a tarefa.
`validateOnly` não é um campo reconhecido pela implementação atual.
