# Lambda de execução por SSH

`lambda_function.handler` inicia o container `jornal-de-vagas` já criado na
instância Lightsail `Bots`. A chamada retorna após `docker start`; a tarefa
continua na VPS, com logs e código de saída consultáveis pelo Docker.

Variáveis da função: `LIGHTSAIL_INSTANCE=Bots` e
`CONTAINER_NAME=jornal-de-vagas`. A região vem do ambiente AWS da Lambda.

A função usa `GetInstanceAccessDetails` a cada chamada, verifica a chave do
servidor fornecida pelo Lightsail e usa um certificado SSH temporário. Abre
TCP 22 somente para seu IPv4 de saída e remove essa regra em `finally`.
Os arquivos temporários da chave são removidos ao sair do contexto.

O evento `{"validate_only":true}` conecta por SSH e consulta o ID e o estado
do container, sem executar `docker start`. O evento de execução é `{}`.
Não é necessário copiar as credenciais de email ou do Codex para a Lambda.

O pacote usa Python 3.13, arquitetura x86_64 e dependências Linux. As dependências
de `requirements.txt` devem ser instaladas na raiz do ZIP, junto de `lambda_function.py`.
O diretório `tmp/` da raiz do repositório é usado para montar o pacote.

`deployment.json` registra os recursos e o hash do pacote publicado. A validação
de 04/12/2026 confirmou SSH, consulta do container e remoção da regra temporária
de firewall, sem iniciar a tarefa. O hash local do ZIP corresponde ao `CodeSha256`
da função. O bucket de implantação tem todos os bloqueios de acesso público ativos.

O EventBridge Scheduler `jornal-de-vagas-daily-0700` está ativo em `sa-east-1`.
A expressão `cron(0 10 * * ? *)` no fuso UTC equivale diariamente a 07:00 GMT-3.
A janela flexível está desativada. O destino é `jornal-de-vagas-start`, com
entrada `{}` e uma role que permite invocar somente essa função. A confiança
da role está limitada à conta e ao grupo `default` do Scheduler nessa região.
A primeira execução prevista é 05/12/2026 às 07:00 GMT-3.

Uma chamada real do Scheduler em 04/12/2026, com `validate_only=true`, confirmou
a integração até a consulta do container via SSH. O agendamento temporário foi
removido automaticamente e a tarefa não foi iniciada. O simulador IAM havia
retornado negação ligada ao Organizations; a chamada real com a mesma role
concluiu sem erro, conforme o request ID registrado em `deployment.json`.
