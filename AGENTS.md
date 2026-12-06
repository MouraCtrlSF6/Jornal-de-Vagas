# Jornal de Vagas

Leia agent/src/codex/prompts/job-search.md antes da rotina.
collector/empresas.json é o cadastro único.
A aplicação dispara npm start --prefix collector e aguarda o processo encerrar.
Só então chama o agente com o caminho exato do relatório final; o agente lê os
PDFs/JSONs dessa execução e não inicia o coletor. A coleta usa Playwright SDK e
Chromium com interface. Durante a rotina,
o agente não usa MCP, não navega nos portais nem inspeciona ou modifica o coletor.

agent/docs contém perfil, experiências e currículos. Estágio e tempo efetivo
contam juntos como experiência profissional; projetos pessoais/estudos separados.
Não acrescente regras ou políticas sem confirmação do usuário. A busca diária
é autônoma. Não faça candidaturas, contatos com recrutadores ou subagentes.

O agente avalia e chama prepare; não envia email, não registra nem limpa arquivos.
A aplicação envia pelo serviço de email. Após confirmação com ID, registra pelo
utilitário e executa cleanup. Exclua somente os PDFs da execução confirmada,
dentro de collector/pdfs. Preserve todos os JSONs e os currículos.
O histórico único é agent/data/history.json.

Desenvolvimento: npm test --prefix agent, npm test --prefix collector e
npm run test:browser --prefix collector. Ative o ambiente Python do agente antes
dos testes. Use a skill SKILL.md para commits.
