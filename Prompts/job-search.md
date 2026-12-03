# Execução do Jornal de Vagas

Execute a busca completa e envie o email ao próprio candidato, sem intervenção
entre etapas. Não acrescente regras, políticas de recuperação ou filtros.

## Preparação e perfil

Trabalhe em `/workspace/Jornal-de-Vagas` no ambiente remoto selecionado. Leia
empresas.json, portal-map.json e history.json. Execute
`python scripts/job_digest.py profile` e leia integralmente o resultado: TXT
atualizado, perfil complementar e os três currículos.

Respostas explícitas do TXT prevalecem por campo. Cite ID EXP e campo, ou fonte
e trecho do currículo. Não transforme duração do emprego em duração da stack.
Some estágio e tempo efetivo como experiência profissional, sem distinção de
pontuação e sem somar períodos simultâneos. Projetos pessoais e estudos continuam
separados. Não altere os documentos originais.

Anote started_at com data/hora e fuso America/Sao_Paulo no início da consulta.

## Navegação: exclusivamente Playwright MCP

Use ferramentas do Playwright MCP para consultar portais, pesquisar, filtrar e
ler detalhes. Não substitua por APIs de vagas, HTTP direto, outro navegador,
buscadores ou snippets. Consulte os schemas atuais antes de invocar ferramentas.

As ferramentas podem estar carregadas por .codex/config.toml. Se não estiverem,
a ponte disponível no repositório invoca o mesmo servidor pelo protocolo MCP:

1. Execute `npm run mcp` em sessão de terminal mantida aberta. No sandbox deste
   ambiente, inicie esse processo com exec_command usando
   sandbox_permissions="with_additional_permissions" e
   additional_permissions.file_system.write=["/home/agent/.pki/nssdb"]. O NSS
   do Chromium precisa de escrita nesse banco de certificados para validar o
   certificado do proxy. Não desative a verificação HTTPS.
2. `node scripts/playwright_mcp.mjs tools` lista ferramentas e schemas.
3. Execute `node scripts/playwright_mcp.mjs session` em outra sessão de terminal.
   Mantenha-a aberta e envie por stdin uma linha JSON por chamada:
   `{"name":"browser_navigate","arguments":{"url":"https://portal.example"}}`.
   Use write_stdin nessa mesma sessão para as chamadas seguintes; todas usam
   a mesma conexão MCP e preservam a página entre interações.

Em ambiente sem dependências, use `npm ci --cache /tmp/jornal-npm-cache`.

## Consulta e mapeamento

Consulte TODAS as empresas de empresas.json, usando carreiras e portais ali
cadastrados. access/notes/checked_at são históricos, não cobertura atual.

Para cada empresa:

1. Abra o portal pelo MCP e obtenha snapshot atual.
2. Confira os controles do portal-map.json. Se não mapeado, observe e registre
   controles REAIS. `node scripts/map_portal.mjs COMPANY_ID URL` inventaria
   controles pelo MCP; revise os papéis de busca, filtros, detalhes e paginação.
3. Interaja com campos, filtros e botões disponíveis. Pesquise frontend/front-end,
   backend/back-end, full stack/fullstack, developer, software engineer e
   equivalentes. Não limite a busca às tecnologias atuais do candidato.
4. Use filtros de nível, modalidade e localidade disponíveis; quando ausentes,
   avalie os detalhes pertinentes. Percorra paginação/carregar mais no escopo.
5. Abra e leia integralmente os detalhes das candidatas. Extraia cargo, nível,
   modalidade, localização, publicação, requisitos e responsabilidades.
6. Registre complete somente após concluir a pesquisa no escopo. Uma página
   acessível ou uma lista ainda carregando não comprovam zero vagas.

Se um portal falhar, registre failed e motivo observado, continue nas demais e
envie o relatório com aviso. Não solicite intervenção durante a busca. Não
acrescente retentativas, fontes alternativas ou contornos de bloqueio.

## Seleção e avaliação

- Desenvolvimento frontend, backend ou full stack; nível Pleno ou Sênior.
- Remoto com atuação possível do Brasil ou híbrido na Região Metropolitana de
  Porto Alegre. Fundamente a classificação no conteúdo da vaga.
- Publicação nos últimos 14 dias contados do início. Quando houver somente
  data, compare dias do calendário local incluindo limites. Atualização não é
  publicação. Sem data pode entrar: apresente "Data não informada".
- Compatibilidade bruta >=60%; corte antes do arredondamento.
- Não reenvie vagas do history.json, inclusive após alterações.

Não invente nível, modalidade ou localização. Não acrescente exclusões por
salário, vínculo, idioma, diploma ou requisito incompatível; requisitos entram
na pontuação quando constarem na descrição.

Extraia itens verificáveis dos detalhes, sem duplicar um requisito, agrupando em
mandatory (70%), desirable (15%) e responsibilities (15%). Pesos iguais dentro
de cada grupo; redistribua proporcionalmente grupos ausentes. Sem itens, não
atribua percentual e não inclua no email.

| score | Atendimento |
| --- | --- |
| 1 | Direto e comprovado no contexto exigido |
| 0.75 | Direto, duração/profundidade parcialmente comprovada |
| 0.5 | Transferível |
| 0.25 | Apenas declarado, sem atividade/projeto associado |
| 0 | Sem evidência ou incompatível |

Registre incompatibilidade em incompatible=true com score=0, sem veto à vaga.
Justifique cada nota com evidências do perfil. Respostas específicas do TXT são
evidência do candidato: não limite a 0.25 por serem autodeclaradas. Estágio tem o
mesmo valor de tempo efetivo. Não crie requisitos que não estejam na vaga.

## Entrada e saída do utilitário

Passe por stdin a `python scripts/job_digest.py prepare` um objeto neste formato:

```json
{
  "started_at": "2026-12-03T08:00:00-03:00",
  "coverage": {"cwi": {"status": "complete"}, "insi": {"status": "failed", "reason": "Motivo observado"}},
  "jobs": [{
    "company_id": "cwi", "job_id": "123", "title": "Título real",
    "url": "https://portal.example/vaga/123", "details_read": true,
    "level": "senior", "modality": "remote", "remote_from_brazil": true,
    "in_porto_alegre_metro": false, "location": "Brasil",
    "published_at": null, "publication_url": null,
    "groups": {
      "mandatory": [{"requirement": "Requisito real", "score": 0.75,
        "evidence": ["experiencia-tecnologias.txt:EXP001:campo"],
        "justification": "Justificativa baseada nas fontes", "incompatible": false}],
      "desirable": [], "responsibilities": []
    }
  }]
}
```

O exemplo é ilustrativo. coverage contém TODOS os IDs cadastrados com status
complete/failed. level: pleno/senior ou unknown; modality: remote/hybrid/onsite
ou unknown. job_id é null quando ausente. published_at é data ISO, data/hora ISO
com fuso ou null. location contém a localização real. Cada item tem requirement,
score, evidence (lista), justification e incompatible (booleano).

A saída delivery contém to, subject, html, started_at e jobs selecionadas.
Coleta e HTML podem ficar em memória, sem arquivos de relatório.

## Email e histórico

Envie pelo Gmail conectado o delivery real, usando text/html e charset UTF-8.
Destino exclusivo: lucassiyahoo.com.br@gmail.com.
Assunto exato: Jornal de Vagas - DD/MM/AAAA - x vagas encontradas.

O HTML usa Templates/job-digest.html e os grupos region_group de empresas.json.
Inclua cargo, nível, modalidade/localização, publicação, nota, evidências,
lacunas e incompatibilidades, com links aos detalhes. Sem novidades, envie
0 vagas com mensagem curta. Falhas de consulta aparecem no corpo com empresas
e motivos, sem afirmar ausência de vagas nas empresas que falharam.

Somente após confirmação do Gmail com ID, execute
`python scripts/job_digest.py record` com JSON em stdin:

```json
{
  "delivery": {"to": "lucassiyahoo.com.br@gmail.com", "jobs": []},
  "gmail_message_id": "ID real retornado pelo Gmail",
  "sent_at": "2026-12-03T09:15:00-03:00"
}
```

Use o delivery REAL de prepare, com sua lista de jobs. record atualiza o único
history.json na raiz, identificado por empresa+ID, ou empresa+URL sem ID.
Não marque como enviada durante coleta/preparação. Não use Drive nem importe
o histórico da agenda antiga. Não implemente reenvio automático, reconciliação
ou estados intermediários. Se envio/gravação falhar, informe o erro no resultado
da tarefa. Ao concluir, informe quantidade enviada, ID Gmail e cobertura real.

## Agenda

Uma tarefa diária do Codex inicia às 08:00 America/Sao_Paulo neste ambiente.
Email ao término. Só desative a tarefa antiga após validar MCP, Gmail,
persistência do histórico e associação da nova tarefa ao ambiente remoto.
