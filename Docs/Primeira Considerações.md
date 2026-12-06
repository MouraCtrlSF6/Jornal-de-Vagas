**`agent/src/codex/instructions.js`**

O arquivo job-search.md deve ficar em uma pasta com caminho fixo: `agent/src/codex/prompts`.

O projeto raiz terá a estrutura:
	Jornal de Vagas/
	├── agent/
	└── collector

Remova o parâmetro projectRoot da função loadInstructions.
Crie /src/codex/utils/path-resolver.js
Crie uma classe chamada PathResolver com dois métodos estáticos: projectRoot e codexPath. O método projectRoot é responsável unicamente por resolver o caminho da raiz do projeto. O método codexPath é responsável unicamente por resolver o caminho do codex cuja versão foi fixada na imagem.

Chame esse projectRoot em loadInstructions.

**`agent/src/codex/codex-client.js`**

Vamos renomear o arquivo para agent.js
Esse arquivo vai deixar de ser funcional e será orientado a objetos.
Criaremos uma classe Agent.
A classe terá um atributo _codex que será acessada apenas pela instância.
A classe não recebe mais o parâmetro codexPath. Ao invés disso, chama o método em PathResolver. o construtor define a config forced_login_method: "chatgpt". A instância de new Codex é configurada e atribuida a _codex.

Defina o método startThread com as configurações:

```
    sandboxMode: "workspace-write",
    networkAccessEnabled: true,
    approvalPolicy: "never",
    webSearchMode: "disabled",
    model: "gpt-6-luna",
    modelReasoningEffort: "medium",
    workingDirectory
```

workingDirectory será recebido por parâmetros no método.

Defina o método runThread. Esse método recebe instructions, thread como parâmetro. Será responsável por chamar thread.run, passando options como parâmetro. Retorna a resposta do agente.

Defina o método evaluateJobs. Esse método recebe um parâmetro signal opcional.
Esse método é responsável por orquestrar as chamadas de startThread e runThread para realizar a tarefa especifica de avaliar as vagas.
Deve resolver as instruções usando loadInstructions(), criar o schema de resposta a partir de const schemaUrl = new URL("./assessment.schema.json", import.meta.url), implementar os try catchs necessários e as validações da resposta.

Retorno:

```
{
    threadId: thread.id,
    delivery: assessment.delivery,
    usage: result.usage,
  };
```

**`agent/src/codex/evaluate-jobs.js`**
Com a classe Agent, esse arquivo se torna desnecessário.
