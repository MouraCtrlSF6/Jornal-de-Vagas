# Definições do template de email — Jornal de Vagas

Este documento consolida as definições aprovadas para o novo template de email. As imagens de referência usam dados ilustrativos.

## 1. Direção visual

- Visual moderno, com cores harmônicas e sem alto contraste.
- Cabeçalhos das colunas centralizados.
- Labels de região alinhadas à esquerda, conforme a definição específica da seção 3.
- Não exibir legenda nem indicadores de cores abaixo das tabelas.

## 2. Estrutura do corpo da mensagem

1. Cabeçalho do email.
2. Tabelas de vagas agrupadas por região.
3. Aviso das empresas que falharam na consulta, gerado por `failure_notice`, ao fim do corpo da mensagem.

## 3. Agrupamento por região

### Exibição e ordenação

- Manter uma tabela por região.
- Exibir as regiões nesta ordem: **América do Norte**, **EMEA**, **Brasileiras**.
- Omitir regiões sem vagas encontradas.
- Manter a indicação da quantidade de vagas por região.
- Ordenar as vagas por nome da empresa, em ordem alfabética, dentro de cada região.
- Dentro da mesma empresa, ordenar por nível na sequência Sênior, Pleno e Não ficou claro. Preservar a ordem de entrada em caso de empate.

### Labels regionais

- Remover o fundo verde das labels.
- Alinhar as labels à esquerda.
- Usar `:` entre o nome da região e a quantidade de vagas, substituindo o traço.
- Reduzir ligeiramente o tamanho do texto em relação à referência anterior.

| Região | Cor do texto | Exemplo de label |
| --- | --- | --- |
| América do Norte | Vermelho escuro | América do Norte: 2 vagas |
| EMEA | Azul escuro | EMEA: 1 vaga |
| Brasileiras | Verde | Brasileiras: 2 vagas |

## 4. Colunas da tabela

| Coluna | Campo ou origem | Definição |
| --- | --- | --- |
| Empresa | Empresa da vaga | Manter; serve de critério para a ordenação alfabética. |
| Vaga | Título da vaga | Manter. |
| Nível | `level` | Exibir `Pleno`, `Sênior` ou `Não ficou claro`. |
| Modalidade | Modalidade da vaga | Adicionar; valores permitidos: `Remoto`, `Híbrido` ou `Não ficou claro`. |
| Publicação | `publication` | Normalizar o texto da data para `DD/MM/AAAA`. |
| Compatibilidade | `score` | Exibir o percentual em negrito, com a cor correspondente à faixa definida na seção 5. |

Remover a coluna **Análise**, correspondente a `analysis`.

## 5. Compatibilidade: formatação e estilos

Ao atribuir `score` a `values`, aplicar a formatação em negrito e a cor correspondente ao percentual.

| Faixa de compatibilidade | Cor do texto | Peso |
| --- | --- | --- |
| 60% a 74,99% | Laranja escuro | Negrito |
| 75% a 84,99% | Amarelo escuro | Negrito |
| 85% a 100% | Verde escuro | Negrito |

Esta é a distribuição final de cores: amarelo e laranja foram invertidos em relação à definição inicial.

Os estilos devem ser centralizados em um dicionário, seguindo o padrão de `styling` utilizado em `failure_notice`.

Não exibir legenda das faixas de cores abaixo das tabelas.

## 6. Aviso de falhas: `failure_notice`

### Responsabilidade e posição

- `failure_notice` é o método responsável por gerar o HTML do toast de aviso das empresas que falharam.
- Adicionar seu retorno ao **fim do corpo da mensagem**, depois das tabelas de vagas.

### Formatação de `reasons`

- Exibir o nome de cada empresa em itálico, seguido de `:`.
- Exibir cada motivo de falha em uma linha própria, recuada abaixo do nome da empresa.
- Usar mensagens amigáveis.

Formato esperado:

```text
NOME_DA_EMPRESA:
    Mensagem amigável com motivo 1 de falha
    Mensagem amigável com motivo 2 de falha
```

No HTML, `NOME_DA_EMPRESA` deve estar em itálico.

### Conteúdo das mensagens

- Ao mencionar códigos HTTP, incluir o código e a descrição do erro, por exemplo: `403 - Forbidden`.
- Não mencionar nomes de funções.
- Não expor termos puramente técnicos, identificadores internos ou logs brutos.
- Traduzir os motivos técnicos para mensagens compreensíveis, preservando o motivo da falha.

| Motivo original | Mensagem amigável |
| --- | --- |
| `HTTP 403` | `403 - Forbidden.` |
| `pdf: page.waitForFunction: Timeout 15000ms exceeded` | `Timeout de 15 segundos excedido durante a consulta.` |
| `search: pagination_limit: limite de 500 páginas atingido` | `Limite de 500 páginas atingido.` |

Exemplo de apresentação:

*NOME_DA_EMPRESA:*

&emsp;Timeout de 15 segundos excedido durante a consulta.<br>
&emsp;Limite de 500 páginas atingido.

## 7. Escopo desta definição

As definições acima orientam o novo template. A criação das imagens de referência e deste documento não altera a implementação do email.
