---
name: commit-changes
description: Revisar alterações do repositório Git atual, corrigir falhas de validação e criar commits coesos com tipo, escopo opcional, emoji Gitmoji e descrição no idioma do projeto. Usar quando o usuário pedir para commitar ou organizar mudanças pendentes; não executar commits quando o pedido for apenas revisar ou sugerir mensagens.
---

# Commits organizados

Criar commits locais a partir das mudanças autorizadas, após analisar os arquivos modificados e novos e aprovar todas as verificações do projeto. O padrão das mensagens foi adaptado do arquivo `Commits.txt` fornecido pelo usuário.

## Inspecionar e agrupar

- Confirmar a raiz e a branch com `git rev-parse --show-toplevel` e `git branch --show-current`. Ler os `AGENTS.md` aplicáveis, manifestos, scripts de qualidade e workflows relevantes; não presumir o estado de uma execução anterior.
- Inspecionar `git status --short`, `git diff`, `git diff --cached` e os arquivos não rastreados de `git ls-files --others --exclude-standard`. Abrir arquivos novos, que não aparecem no diff comum. Revisar binários e arquivos gerados quando fizerem parte da mudança.
- Entender comportamento, dependências, testes e documentação antes de decidir os grupos. Preservar alterações fora do escopo autorizado, inclusive as já staged; não executar `reset`, `restore`, limpeza ou stash sobre trabalho alheio para facilitar o processo.
- Não incluir credenciais, segredos, arquivos temporários ou resultados de teste por acidente.
- Formar grupos por intenção e comportamento, não por extensão ou pasta. Manter implementação, testes, tipos, dependências e documentação necessários à mesma mudança em um commit coeso. Separar correções independentes, refatorações, documentação autônoma e manutenção quando puderem ser entendidas isoladamente.
- Ordenar os commits por dependência. Nenhum commit deve depender de código incluído apenas no próximo. Não impor uma quantidade fixa de commits nem separar mudanças pequenas artificialmente.
- Para mudanças independentes no mesmo arquivo, selecionar hunks com `git add -p` ou preparar um patch de índice cuidadosamente revisado. Preferir paths explícitos a `git add .` ou `git add -A` sem revisão.

## Aprovar as verificações antes de commitar

Esta etapa é obrigatória antes de qualquer commit, inclusive para documentação, manutenção ou mudanças pequenas.

1. Descobrir e executar build, linter, validações e testes definidos pelo projeto. Consultar scripts, instruções locais e CI para identificar formatação, tipos, complexidade, testes unitários, integração e E2E. Usar comandos finitos, sem modo watch, e registrar o resultado de cada comando separadamente. Não executar deploy, publicação ou migração de produção como se fossem validações.
2. Executar as verificações gerais obrigatórias e os percursos adicionais exigidos pelos arquivos alterados. Não trocar a suíte definida por um teste isolado apenas para obter aprovação. Respeitar as regras explícitas do projeto para seleção de testes condicionais.
3. Examinar as falhas e aplicar as correções cabíveis antes de criar commits. Corrigir implementação, tipos, formatação, dependências, configuração ou testes desatualizados conforme a causa demonstrada. Uma falha preexistente também impede o commit: não tratá-la como exceção automática.
4. Não enfraquecer verificações para fazê-las passar: não pular testes, remover asserções válidas, reduzir limites, excluir código das métricas ou desabilitar hooks. Ajustar testes apenas quando o comportamento correto e o contrato vigente justificarem a mudança.
5. Após correções, repetir as verificações afetadas e concluir os demais comandos obrigatórios sobre o estado final. Verificação não executada, interrompida ou indisponível não equivale a aprovação. Avaliar e relatar avisos materiais, sem tratar avisos aceitos pelo projeto como falhas automaticamente.
6. Se faltar ferramenta, credencial, serviço ou decisão necessária, tentar resolver dentro da autorização existente. Sem correção segura, ou quando a solução exigir ampliação relevante de escopo, apresentar o impedimento e aguardar a informação ou autorização necessária. Não criar commits com verificações obrigatórias falhando ou pendentes.

### No Órbita Matemática

Conferir os comandos atuais antes de executá-los. Na configuração usada como base desta skill, executar:

```text
npm run build
npm run lint
npm run format:check
npm test
npm run metrics:check
```

Para UI, navegação ou persistência, executar também os percursos pertinentes com `npm run test:e2e`, incluindo autoria, reordenação, componentes e notificações quando afetados. Mudanças de regras Firebase exigem o comando de emuladores do `AGENTS.md`, com dados fictícios. Mocks não comprovam o funcionamento do Firebase remoto. Se uma checagem global falhar fora dos arquivos alterados, corrigir de forma cabível ou interromper os commits; checar somente os arquivos alterados não substitui a aprovação global exigida.

## Conferir o conteúdo a commitar

- Verificações do diretório de trabalho não provam que um subconjunto staged funciona sozinho. Se a separação retirar uma dependência necessária, reagrupar a mudança ou verificar o snapshot exato a commitar em um ambiente isolado permitido, preservando o trabalho atual.
- Antes de cada commit, conferir `git diff --cached --stat`, o diff staged completo e `git diff --cached --check`. Garantir que o conteúdo staged corresponda ao grupo e ao estado validado. Novas alterações exigem revalidação dos comandos afetados antes de continuar.

## Escrever as mensagens

Usar a estrutura fornecida no anexo, com um espaço entre emoji e descrição:

```text
<tipo>(<escopo opcional>):<emoji> <descrição>
```

Sem escopo, usar `<tipo>:<emoji> <descrição>`. Escrever uma descrição curta no imperativo, no idioma padrão do projeto; no Órbita Matemática, usar português. Escolher o tipo pelo efeito da mudança e um emoji compatível do [Gitmoji](https://gitmoji.dev). Os pares abaixo são sugestões, não um vínculo obrigatório entre tipo e emoji.

| Tipo       | Uso                                         | Emoji sugerido |
| ---------- | ------------------------------------------- | -------------- |
| `feat`     | Novo recurso ou funcionalidade              | ✨             |
| `fix`      | Correção de bug                             | 🐛             |
| `hotfix`   | Correção urgente na branch de produção real | 🚑️             |
| `docs`     | Apenas documentação ou comentários          | 📝             |
| `style`    | Formatação sem mudança de lógica            | 🎨             |
| `refactor` | Reestruturação sem novo recurso ou correção | ♻️             |
| `perf`     | Melhoria de desempenho                      | ⚡️             |
| `test`     | Adição ou correção de testes                | ✅             |
| `chore`    | Manutenção e configuração geral             | 🔧             |
| `build`    | Sistema de build ou dependências externas   | 📦️             |
| `ci`       | Integração contínua e seus workflows        | 👷             |
| `revert`   | Reversão de commit                          | ⏪️             |

Não presumir que a branch de produção se chama `master`; conferir o repositório. Não criar versões ou tags automaticamente a partir do tipo escolhido.

```text
feat(catalogo):✨ permita reordenar questões por teclado
fix(salas):🐛 preserve a identidade do aluno ao retomar
refactor(ui):♻️ extraia as ações de confirmação
```

Adicionar corpo apenas quando motivo, compatibilidade ou decisão técnica precisarem de explicação. Para mensagens multilinha, gravar o texto exato em arquivo UTF-8 e usar `git commit --file`, evitando interpolação do shell.

## Concluir

- Criar os commits somente após aprovação das verificações. Um pedido explícito para commitar já autoriza commits locais; não solicitar nova confirmação rotineira.
- Verificar os commits com `git log` ou `git show` e conferir `git status --short`. Informar hashes, mensagens, validações e alterações deliberadamente restantes. Sem alterações autorizadas, não criar commit vazio.
- Não fazer push, abrir PR, publicar, reescrever histórico ou usar `--amend` sem autorização correspondente. Não pular hooks em caso de falha; corrigir e repetir as verificações pertinentes.
