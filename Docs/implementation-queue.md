# Fila de melhorias do Jornal de Vagas

Somente um item pode estar em execução. Ao concluí-lo, apresentar alterações,
validação e limitações, solicitar revisão e aguardar aprovação explícita para
iniciar o próximo. Correções da revisão permanecem no mesmo item. A aprovação
do resultado não autoriza os demais itens automaticamente.
Essas pausas se aplicam ao desenvolvimento. As buscas diárias continuam seguindo
o fluxo autônomo já aprovado.

| Nº | Tratativa e entrega | Estado |
| --- | --- | --- |
| 1 | Corrigir seletores: alvos únicos, visíveis e habilitados; contexto para duplicidades; validação em Arc, Amazon, V4 e Altus. | Aguardando revisão do usuário |
| 2 | Validar carregamento por sinais observáveis de prontidão, vazio, erro ou tempo esgotado. | Pendente |
| 3 | Confirmar o efeito de pesquisas, localidades e filtros antes de continuar; validar Sicredi. | Pendente |
| 4 | Concluir pesquisa e detalhes de uma empresa antes de iniciar outra. | Pendente |
| 5 | Preservar listagem, filtros e paginação em uma aba ao ler detalhes em outra. | Pendente |
| 6 | Diagnosticar HTTP 200 incompleto com console e rede pelo MCP, distinguindo recursos necessários e acessórios. | Pendente |
| 7 | Verificar resultado/status de navegações provocadas por formulários, sem ampliar inicialmente o retry. | Pendente |
| 8 | Apresentar política concreta de recuperação para carregamento parcial, com condição, limite, espera e preservação de filtros. Não ativar a política neste item. | Pendente |
| 9 | Implementar somente a política aprovada na revisão do item 8, testando limites e evitando multiplicação de tentativas. | Pendente |
| 10 | Investigar 403 de iFood e GitHub e apresentar evidências/caminhos possíveis; novas políticas dependem de decisão do usuário. | Pendente |
| 11 | Revisar caminhos públicos oficiais de Turing, Revelo e Arc e apresentar eventuais decisões sobre autenticação. | Pendente |
| 12 | Diferenciar falhas de conexão, carregamento, interação e autenticação no diagnóstico/email, preservando assunto, template e seleção. | Pendente |
| 13 | Validar as 39 empresas, enviar digest pelo fluxo aprovado e conferir histórico somente após confirmação do Gmail. | Pendente |

Os testes intermediários não enviam emails nem registram vagas no histórico.
Aplicar testes proporcionais e Playwright MCP nos portais pertinentes. Falhas
externas limitam a validação real e não contam como teste aprovado. Novas regras
exigem decisão prévia do usuário. Não criar subagentes nem candidaturas.

## Entrega do item 1 — 03/12/2026

- Ponte valida alvos antes de browser_type, browser_click e browser_select_option.
- Inventário gera CSS único a partir de atributos/contexto observados. Quando
  não há CSS único, a interação usa referência do snapshot atual.
- Mapa revisado para os quatro portais; revisão de seletores não significa
  pesquisa de vagas concluída.
- Validação: 34 testes unitários e integração MCP local aprovados. A integração
  cobre duplicidade, alvo ausente, visibilidade, habilitação, botões de ícone e
  continuidade da ponte após recusar alvo inválido.

| Portal real | Evidência da validação do alvo |
| --- | --- |
| Arc | Seletor genérico recusado por encontrar dois campos. Cada campo preenchido por sua referência no contexto correto do snapshot. |
| V4 | #name encontrado na página atual e preenchido após validação. |
| Altus | Campo preenchido e botão de ícone acionado por button[aria-label="Buscar"]. |
| Amazon | Campo de busca preenchido; botão Search jobs identificado no snapshot e acionado. URL resultante continha base_query=developer. |

Os testes reais validam a identificação/interação com os controles. Não validam
carregamento completo, efeito de todos os filtros ou seleção de vagas, que
permanecem nos itens seguintes. Nenhum email enviado e nenhuma vaga registrada
no histórico. Item 2 ainda não iniciado.
