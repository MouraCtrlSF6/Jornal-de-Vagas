# Migração release/v0.2.0

A migração aprovada para Playwright SDK substitui a fila anterior de melhorias
da navegação interativa MCP. A cópia anterior das alterações locais foi
preservada em /tmp/jornal-before-sdk.tar.gz durante a implementação.

Entrega: coletor enviado pelo usuário, paginação corrigida, navegador com
interface, retry 503 aprovado, avaliação de PDFs, integração com Gmail/histórico
e limpeza somente dos PDFs atuais após confirmação e registro. Não adicionar
políticas de recuperação ou critérios além dos já aprovados.

Os testes não enviam emails nem alteram o histórico real. A validação externa
registra falhas de portais como cobertura incompleta, sem confundir abertura
ou ausência de documentos com busca concluída.

Implementação concluída. Os resultados e as limitações da validação estão em
[migration-validation.md](migration-validation.md).
