# Jornal de Vagas

Execute a aplicação sob demanda usando os comandos de agent/README.md.
A rotina do agente está em agent/src/codex/prompts/job-search.md.
O agente dispara o coletor, aguarda e avalia os PDFs/JSONs desta execução contra
as fontes de agent/docs. O utilitário calcula notas e prepara HTML; a aplicação
envia pelo serviço de email, registra e limpa somente os PDFs atuais.
Preserve JSONs, currículos e documentos de outras execuções.
Não use MCP nem navegue nos portais. Não modifique o coletor, não crie subagentes,
não faça candidaturas nem contatos com recrutadores.
