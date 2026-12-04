# Jornal de Vagas

Leia Prompts/job-search.md antes da rotina. empresas.json é o cadastro único.
A coleta usa o SDK Playwright com Chromium com interface. O agente diário
executa npm start, aguarda e lê os PDFs/JSONs da execução; não usa MCP, não navega
nos portais nem inspeciona ou modifica o código do coletor.

Docs e Prompts/profile.md são as fontes do perfil. Estágio e tempo efetivo
contam juntos como experiência profissional; projetos pessoais/estudos separados.
Não acrescente regras ou políticas sem confirmação do usuário. A busca diária
é autônoma. Não faça candidaturas, contatos com recrutadores ou subagentes.

Após Gmail confirmado, registre pelo utilitário e exclua somente os PDFs da
execução atual pelo comando cleanup. Preserve todos os JSONs e os currículos.

Desenvolvimento: npm test e npm run test:browser. Use a skill SKILL.md para commits.
