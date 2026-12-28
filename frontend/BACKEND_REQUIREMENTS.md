# PrintOps · Contratos necessários no Spring Boot

O backend é responsável por calcular, validar, ordenar, agrupar, paginar e gerar arquivos. O frontend envia filtros, apresenta respostas e baixa arquivos. As seções de propostas distinguem funcionalidades futuras das já integradas. Nenhuma rota proposta é chamada pelo frontend. Os exemplos são exclusivos desta documentação.

## Situação verificada

A API Java local atende na porta 8080, sem context path. O prefixo `/api` pertence ao proxy. A inspeção dos controllers, DTOs, mappers, serviços e repositórios identificou os seguintes contratos em uso.

| Recurso | Resposta existente | Limite para a interface |
| --- | --- | --- |
| `GET /factory`, `GET /factory/name/{name}` | Lista ou um objeto na pesquisa, com `sectors` | Busca parcial pode encontrar mais de um objeto. |
| `GET /sector`, `GET /sector/name/{name}` | Página ou lista na pesquisa, com `factoryName` e `printers` | Sem `factoryId`. |
| `GET /printer/factory/{factoryName}`, `GET /sector/factory/{factory}` | Página de impressoras ou setores com `page`, `size` e `sort`. Nome da fábrica no caminho. | Ambas retornaram HTTP 200. Os repositórios pesquisam por parte do nome da fábrica, sem distinguir maiúsculas e minúsculas. Podem incluir fábricas com nomes que contenham o selecionado. |
| `GET /printer`, `GET /printer/{id}`, pesquisas por nome ou IP | Página, objeto ou lista. Inclui `sectorName`, `factoryName`, `countings` e `occurrences` | Sem IDs de localização ou consumo. As contagens são uma lista completa sem ordem declarada. |
| `GET /occurrence`, `/occurrence/printer/{printer}`, `/occurrence/occurrenceType/{occurrenceType}`, `/occurrence/occurrenceStatus/{occurrenceStatus}` | Página de `OccurrenceResponseDto` com nome da impressora, tipo, status, ID e observação | Um filtro por consulta. Sem ID da impressora ou data de criação na resposta. |
| `GET /occurrence/createdAt/{createdAt}` | Lista simples por data ISO. A ausência de resultados gera 404 com `ResponseError` | Um 404 genérico de rota não significa lista vazia. |
| `POST /occurrence`, `DELETE /occurrence/{id}/cancelled` | Criação retorna o DTO com 201. Cancelamento sem corpo retorna 204, 404 se inexistente ou 409 se já cancelada. | O cancelamento continua usando DELETE. |
| `PATCH /occurrence/{id}/resolved` | Sem query e sem corpo. O serviço define o status `RESOLVED` pelo ID da ocorrência. Retorna `OccurrenceResponseDto` com 200, 400 para dados inválidos ou 404 para ocorrência inexistente. | A interface oferece resolução apenas para `OPEN` e não oferece reabertura. |
| `GET /counting`, `GET /counting/referenceDate/{referenceDate}` | Página com nome da impressora, contadores, referência e horário | Sem `printerId`. A consulta ordenada por registro é suficiente para a tabela de leituras recentes. |
| `GET /counting/printer/{printerName}` | Página de contagens com `page`, `size` e `sort`. A data é opcional na interface. | O servidor aceita correspondência parcial. Sem registros, a API local retornou HTTP 200 com página vazia. |
| `GET /counting/printer/{printer}/referenceDate/{referenceDate}` | Nome e data ISO, sem paginação. Retorna um único `CountingResponseDto`. | A API local retornou HTTP 200 para uma leitura existente e HTTP 404 com “Contagem não encontrada” para uma leitura ausente. |
| `GET /report/month/{of}/{until}` | Lista simples de `MonthlyReportResponseDto`, sem paginação. Duas competências `YYYY-MM` no caminho. | Consumo mensal integrado. Sem downloads, datas efetivas das leituras, médias ou indicação de cobertura. |
| `POST /counting` | Sem corpo de entrada ou saída | Falhas individuais capturadas internamente. A resposta não comprova sucesso de cada equipamento. |

O detalhe da impressora apresenta `factoryName` e os campos `totalCounter` e `collectedAt` do mesmo registro mais recente. Não há paginação em `PrinterResponseDto.countings`. Se a lista passar a ser parcial, será necessário incluir a última leitura no DTO ou garantir sua presença na página recebida. O horário de registro não comprova a última tentativa de coleta.

### Ocorrências e versão publicada

O código de `OccurrenceController` define oito operações. Listagem, tipo e status retornaram páginas válidas. As consultas por impressora e por data retornaram HTTP 500. O log do Hibernate confirmou as incompatibilidades de tipos descritas nas correções abaixo. Criação, resolução e cancelamento foram testados com simulações restritas à suíte de testes.

A validação de `OccurrenceRequestDto` exige impressora e tipo. Embora o comentário de `OTHER` mencione uma observação obrigatória, o DTO apenas limita o tamanho e o serviço não exige o preenchimento. Se essa restrição for necessária, aplicá-la no servidor e documentar a resposta 400. A interface hoje segue o DTO.

As telas de Fábricas e Setores exibem `FactoryResponseDto.sectors.length` e `SectorResponseDto.printers.length` a partir das coleções completas já retornadas. O badge abre o modal com a mesma lista, sem nova consulta. Uma lista vazia exibe `0`. Uma propriedade ausente ou nula exibe `—`. Se o backend passar a paginar essas coleções internas, o contrato deverá informar o total de vínculos.

### Fabricante atendido

A rota `GET /printer/manufacturer/{manufacturer}` recebe o enum no caminho e `page`, `size` e `sort` na query, sem corpo. O HTTP 500 era causado por `findByManufacturerContainingIgnoreCase`, que aplicava uma operação de texto ao enum. Com `findByManufacturer(Manufacturer, Pageable)`, a API local retornou `Page<PrinterResponseDto>` para os seis valores válidos, inclusive páginas vazias e a segunda página do mesmo fabricante.

### Consumo mensal integrado

**Contrato existente.** `GET /report/month/{of}/{until}`, sem query ou corpo. O frontend envia as competências anterior e atual, inclusive não consecutivas. A resposta é uma lista completa, com uma linha por impressora. Exemplo de formato para `GET /report/month/2026-11/2026-12`

```json
[{"factoryName":"Matriz","sectorName":"Financeiro","printerName":"HP M428","previousReading":12000,"currentReading":15450,"consumption":3450}]
```

Somente o servidor determina as leituras e o consumo. A análise gráfica mensal usa somente a lista completa recebida. O modal soma `consumption`, calcula participações e ordena os rankings localmente. A chave de setor combina fábrica e setor. Cada registro representa uma impressora, inclusive em caso de nomes repetidos. A interface trata uma lista vazia e o HTTP 404 de `CountingNotFoundException` com a mensagem “Contagem não encontrada” como ausência de dados. Um erro de rota ou HTTP 500 permanece visível e permite nova tentativa. Excel e PDF seguem indisponíveis.

A Visão geral usa a mesma rota para cada par de competências consecutivas. O intervalo de 12 meses pode exigir 12 chamadas, com até três em paralelo. O DTO não informa as datas das leituras usadas nem a cobertura real do mês. A média do painel é uma estimativa por dias corridos. A identificação de fábricas e setores depende dos nomes devolvidos. A consulta `GET /report/month/2026-06/2026-07` retornou HTTP 500 no teste local. Uma falha afeta apenas o respectivo ponto da série e as comparações que dependem dele.

**Pendências no contrato existente**

- **P0 — Leitura ausente.** A consulta do exemplo retornou HTTP 500 quando faltava a leitura anterior. Em nova verificação com dados disponíveis, retornou HTTP 200 com 13 registros. O log indicou `NoSuchElementException` em `ReportService.toDto`. Uma impressora com leituras somente depois de `of` pode deixar `previousReading` vazio. Tratar a ausência antes de chamar `get()` e validar os contadores nulos antes da subtração. Preservar a linha e devolver nulo para valores sem base, sem interromper o relatório inteiro.
- **P0 — Cobertura do período.** A busca começa no primeiro dia do mês anterior a `of`. Os limites usados para as duas leituras são apenas superiores. Assim, uma leitura de outro mês pode ser usada, inclusive a mesma leitura nos dois fechamentos. Definir a política de cobertura no servidor e devolver datas efetivas ou situação quando a leitura da competência faltar. Tratar reinício do contador antes de devolver consumo negativo.
- **P1 — Validação de entrada.** O frontend exige `of < until` e impede competências futuras. O serviço também deve validar essas condições e responder com 400 para entradas inválidas, aceitando intervalos não consecutivos.

A proposta de fechamento completo na seção seguinte é uma evolução futura. A interface usa exclusivamente a rota singular já publicada para o consumo mensal.

## Convenções propostas

- Prioridade **P0** para fechar o mês e exportar, **P1** para análises e correções operacionais, **P2** para desempenho e evolução de consultas.
- Todos os GETs abaixo têm request body ausente. As URLs são relativas à raiz do Spring. Os exemplos usam HTTP 200 e JSON, exceto o download binário. Parâmetros marcados com `?` são opcionais.
- **Escopo** significa `factoryId?`, `sectorId?`, `printerId?` (inteiros), `manufacturer?` (enum existente), `active?` (booleano). Cada referência deve ser validada. Filtrar antes de calcular e paginar, sempre por ID. Definir a lotação aplicável ao histórico, especialmente se houver transferências entre setores.
- **Página** significa `page?` (base zero, padrão 0), `size?` (10, 20 ou 50, padrão 10) e `sort?` (campo e direção, como `printerName,asc`). Ordenação estável com desempate por ID. A resposta inclui `content`, `number`, `size`, `totalElements`, `totalPages` e `last`. Os totais representam o filtro completo, inclusive quando a página é vazia.
- **Período** significa `month=yyyy-MM` ou o par `start=yyyy-MM-dd&end=yyyy-MM-dd`, conforme o tipo de consulta. Usar America/Sao_Paulo como referência operacional. Datas civis sem conversão de fuso, instantes com offset.
- Dados insuficientes geram valores nulos e situação explícita. Zero é um resultado válido quando as leituras são iguais. O servidor decide arredondamento, cobertura, validade e situação. Excluir pendentes das somas, informar o número de descartes e retornar total nulo sem pares válidos.
- Responder 400 para parâmetros inválidos, 404 para recurso individual inexistente e 409 para conflitos. Preservar `ResponseError` com mensagem de negócio segura. Não expor comunidade SNMP ou detalhes técnicos.

## Novos endpoints sugeridos

### 1. GET /reports/monthly · P0 · proposta de fechamento ampliado

**Finalidade.** Fornecer o fechamento mensal e o relatório por impressora, sem carregar o histórico no navegador.

**Query parameters.** `month` obrigatório, escopo e página. Exemplo de URL `/reports/monthly?month=2026-12&factoryId=1&page=0&size=10`.

**Regras esperadas.** Usar a última leitura válida dentro do mês imediatamente anterior e a última dentro do mês solicitado, limitada a hoje. Subtrair o contador anterior do atual. Dividir pelos dias corridos entre as datas reais. Identificar mês em curso e medição parcial separadamente. Informar cadastro recente quando comprovável, leitura anterior ou atual ausente, dados insuficientes, intervalo inválido e reinício ou queda do contador. Não recuar para outro mês. Nunca retornar consumo negativo. A média consolidada deve ser definida e devolvida pelo backend.

**Response body.** Página com as datas usadas, leituras e resultados por impressora, mais referência e totais globais.

```json
{
  "month":"2026-12","asOf":"2026-12-22","ongoing":true,
  "content":[{"printerId":42,"printerName":"P42","factoryId":1,"factoryName":"Sul","sectorId":8,"sectorName":"TI","previousDate":"2026-11-30","previousCounter":15000,"currentDate":"2026-12-22","currentCounter":17200,"elapsedDays":22,"consumption":2200,"dailyAverage":100,"partial":false,"status":"IN_PROGRESS"}],
  "number":0,"size":10,"totalElements":1,"totalPages":1,"last":true,
  "totals":{"printers":1,"valid":1,"pending":0,"pages":2200,"dailyAverage":100}
}
```

### 2. GET /reports/period · P0

**Finalidade.** Comparar duas datas exatas por impressora.

**Query parameters.** `start` e `end` obrigatórios, escopo e página. Exemplo de URL `/reports/period?start=2026-12-01&end=2026-12-10&printerId=42`.

**Regras esperadas.** Exigir início anterior ao fim e datas não futuras. Usar exatamente as duas datas, sem buscar substitutas. Aplicar os mesmos critérios de validade, reinício, diferença, média e totais do fechamento.

**Response body.** Página de comparações com as datas solicitadas. Exemplo com leitura final ausente.

```json
{
  "start":"2026-12-01","end":"2026-12-10",
  "content":[{"printerId":42,"printerName":"P42","factoryId":1,"factoryName":"Sul","sectorId":8,"sectorName":"TI","previousDate":"2026-12-01","previousCounter":15100,"currentDate":null,"currentCounter":null,"elapsedDays":null,"consumption":null,"dailyAverage":null,"status":"MISSING_CURRENT"}],
  "number":0,"size":10,"totalElements":1,"totalPages":1,"last":true,
  "totals":{"printers":1,"valid":0,"pending":1,"pages":null,"dailyAverage":null}
}
```

### 3. GET /dashboard/summary · P1

**Finalidade.** Entregar os cards do painel e os indicadores individuais dos detalhes.

**Query parameters.** `month` obrigatório, `factoryId?`, `printerId?`. Exemplo de URL `/dashboard/summary?month=2026-12&factoryId=1`.

**Regras esperadas.** Contar todas as impressoras do escopo. Usar apenas ativas nos dois indicadores de hoje, independentemente do mês analítico. Ausência de leitura não comprova falha de conectividade. Comparar períodos definidos pelo servidor e indicar as bases utilizadas. Retornar variação nula quando a base for zero, ausente ou incomparável. Para uma impressora, incluir a última leitura válida ou nulo.

**Response body.** Indicadores consolidados, datas de referência e cobertura.

```json
{"today":"2026-12-22","month":"2026-12","ongoing":true,"totalPrinters":4,"activePrinters":3,"readToday":2,"missingToday":1,"pages":2200,"dailyAverage":100,"previousMonth":"2026-11","previousPages":0,"variationPercent":null,"valid":1,"pending":3}
```

### 4. GET /dashboard/evolution · P1

**Finalidade.** Alimentar o gráfico geral e o da impressora com uma série pronta.

**Query parameters.** `month`, `window` (7d, 30d, 6m ou 12m), `factoryId?`, `printerId?`. Exemplo de URL `/dashboard/evolution?month=2026-12&window=7d&printerId=42`.

**Regras esperadas.** Encerrar a série no corte do mês. Fornecer os pontos em ordem cronológica, com consumo e cobertura por intervalo. Implementar a diferença entre dias consecutivos para a série diária e o fechamento para a mensal. Preservar lacunas como nulo. Não somar contadores acumulados.

**Response body.** Janela, unidade e pontos ordenados.

```json
{"window":"7d","unit":"day","points":[{"date":"2026-12-16","pages":null},{"date":"2026-12-17","pages":90},{"date":"2026-12-18","pages":0},{"date":"2026-12-19","pages":100},{"date":"2026-12-20","pages":110},{"date":"2026-12-21","pages":80},{"date":"2026-12-22","pages":70}]}
```

### 5. GET /dashboard/ranking · P1

**Finalidade.** Exibir as cinco impressoras de maior consumo.

**Query parameters.** `month`, `factoryId?`, `limit?` (padrão 5). Exemplo de URL `/dashboard/ranking?month=2026-12&limit=5`.

**Regras esperadas.** Considerar todos os pares válidos do escopo antes do limite, ordenar por consumo decrescente, desempatar por ID e calcular a proporção da barra no servidor. Tratar o máximo igual a zero.

**Response body.** Ranking pronto para exibição.

```json
{"month":"2026-12","items":[{"position":1,"printerId":42,"printerName":"P42","sectorId":8,"sectorName":"TI","factoryId":1,"factoryName":"Sul","pages":2200,"barPercent":100}]}
```

### 6. GET /reports/groups · P1

**Finalidade.** Fornecer consumo por setor ou fábrica, incluindo o gráfico por setor do painel.

**Query parameters.** `groupBy` obrigatório (sector ou factory), período, escopo e página. Exemplos de URL `/reports/groups?groupBy=sector&month=2026-12` e `/reports/groups?groupBy=factory&month=2026-12`.

**Regras esperadas.** Calcular primeiro por equipamento com as regras do período escolhido. Agrupar por ID sem misturar setores homônimos. Incluir fábrica nas linhas de setor. Entregar médias, totais e pendências prontos. Paginar grupos no servidor. Em um gráfico paginado, manter a mesma escala em todas as páginas.

**Response body.** Página de grupos. No agrupamento por fábrica, omitir os campos de setor.

```json
{"groupBy":"sector","content":[{"sectorId":8,"sectorName":"TI","factoryId":1,"factoryName":"Sul","printers":1,"valid":1,"pending":0,"pages":2200,"dailyAverage":100,"barPercent":100}],"number":0,"size":10,"totalElements":1,"totalPages":1,"last":true,"totals":{"printers":1,"valid":1,"pending":0,"pages":2200,"dailyAverage":100}}
```

### 7. GET /reports/preview · P0

**Finalidade.** Entregar uma prévia paginada e referências aos arquivos gerados no servidor.

**Query parameters.** `type` obrigatório (monthly, period, printer, sector, factory, history, inventory), escopo e página. Exigir `month` para monthly, printer, sector e factory. Exigir `start` e `end` para period e history. Inventory dispensa período. Exemplo de URL `/reports/preview?type=monthly&month=2026-12&page=0&size=10`.

**Regras esperadas.** Reutilizar serviços do fechamento, período e grupos. No histórico, incluir as duas datas, preservar nulos e não somar contadores. No inventário, ocultar a comunidade. Calcular totais do filtro completo. As URLs de download devem referenciar o mesmo resultado, com validade definida pelo servidor. Em relatórios de fechamento e período, pode-se devolver as mesmas referências diretamente nas respostas dos itens 1 e 2.

**Response body.** Página de linhas tipadas conforme o relatório, totais quando aplicáveis e caminhos relativos à API. Exemplo abreviado de prévia mensal.

```json
{"type":"monthly","month":"2026-12","content":[{"printerId":42,"printerName":"P42","pages":2200,"dailyAverage":100,"status":"IN_PROGRESS"}],"number":0,"size":10,"totalElements":1,"totalPages":1,"last":true,"totals":{"printers":1,"pages":2200,"valid":1,"pending":0},"downloads":{"xlsx":"/reports/files/abc123?format=xlsx","pdf":"/reports/files/abc123?format=pdf"}}
```

### 8. GET /reports/files/{reportId} · P0

**Finalidade.** Baixar o Excel ou PDF gerado integralmente pelo backend.

**Query parameters.** `format` obrigatório (xlsx ou pdf). `reportId` é o identificador opaco da prévia no caminho. Exemplo de URL `/reports/files/abc123?format=pdf`. Sem request body.

**Regras esperadas.** Incluir todos os registros do filtro, sem paginação, com as mesmas regras e totais da prévia. Incluir identidade, filtros, período e instante de geração. Preservar números e textos literais no Excel. Paginar o PDF e suportar acentos e tabelas largas. Não devolver dados sensíveis. Validar acesso e expiração no servidor.

**Response body.** Em 200, bytes do arquivo com `Content-Disposition: attachment` e nome descritivo. Para PDF usar `application/pdf`. Para XLSX usar `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`. O navegador consome o Blob diretamente. Não usar JSON ou base64 no sucesso. Exemplo JSON de erro HTTP 404:

```json
{"time":"2026-12-22T15:30:00","httpStatus":"NOT_FOUND","message":"Relatório indisponível. Gere uma nova prévia."}
```

## Correções e extensões de rotas existentes

Estas são mudanças de contratos já publicados. Os exemplos JSON mostram a resposta proposta, com campos irrelevantes omitidos. Todos os GETs são sem corpo. Os parâmetros de página seguem a convenção acima.

| Método e URL | Prioridade | Query parameters e request body | Finalidade e regras esperadas | Response body e exemplo JSON |
| --- | --- | --- | --- | --- |
| `GET /occurrence/printer/{printer}` | P1 | `page`, `size`, `sort`. Nome codificado no caminho. | A consulta devolveu 500 inclusive para nome existente. `findByPrinter(String)` compara a associação com texto. Consultar `printer.name` (por exemplo, `findByPrinter_NameContainingIgnoreCase`) e paginar no servidor. | Página. `{"content":[{"id":7,"printerName":"P42","occurrenceType":"PAPER_JAM","occurrenceStatus":"OPEN","observation":null}],"number":0,"size":10,"totalPages":1,"totalElements":1,"last":true}` |
| `GET /occurrence/createdAt/{createdAt}` | P1 | Sem query. Data `yyyy-MM-dd` no caminho. | O repositório recebe `LocalDate` para uma coluna `LocalDateTime`. Buscar do início do dia inclusive até o início do dia seguinte exclusivo no fuso do servidor. Manter o 404 de negócio se não houver registros. | Lista. `[{"id":7,"printerName":"P42","occurrenceType":"PAPER_JAM","occurrenceStatus":"OPEN","observation":null}]` |
| `POST /occurrence` | P1 | Sem query. Corpo `{"printerId":42,"occurrenceType":"PAPER_JAM","observation":"Bandeja 2"}` | `OccurrenceMapper.toEntity` ignora `observation` e o serviço não a atribui. Mapear o texto opcional de até 250 caracteres para evitar perda silenciosa. Preservar impressora e status inicial definidos pelo serviço e pela entidade. | 201. `{"id":7,"printerName":"P42","occurrenceType":"PAPER_JAM","occurrenceStatus":"OPEN","observation":"Bandeja 2"}` |
| `GET /counting/printer/{printerName}` | P1 | `page`, `size`, `sort`. Nome no caminho, sem corpo. | O método `findByPrinterNameContainingIgnoreCase` aceita fragmentos. Para cumprir o contrato de nome exato, usar igualdade sem diferenciar maiúsculas e minúsculas antes de paginar. Validar nome inválido com 400. O frontend aceita tanto página vazia quanto 404 de contagem ausente. | `Page<CountingResponseDto>`. Exemplo de página vazia `{"content":[],"number":0,"size":10,"totalElements":0,"totalPages":0,"last":true}` |
| `GET /counting` | P1 | Página, escopo, `referenceDate?` ou `start?` e `end?`. | Permitir histórico por ID, com filtros antes da paginação. Incluir `printerId` também nos demais retornos do mesmo DTO. | Página de leituras. `{"content":[{"id":91,"printerId":42,"totalCounter":17200,"monoCounter":null,"colorCounter":null}],"number":0,"totalPages":1}` |
| `GET /printer` | P2 | Página, escopo, `name?`, `ip?`, `includeCountings?`. | Filtrar no servidor, permitir projeção leve sem carregar o histórico e evitar consultas JPA repetidas. Incluir IDs de setor e fábrica. | Página de impressoras. `{"content":[{"id":42,"sectorId":8,"factoryId":1,"factoryName":"Sul"}],"number":0,"totalPages":1}` |
| `GET /printer/{id}` | P1 | Sem query. ID no caminho. | A fábrica e a coleção de leituras já são retornadas. Incluir IDs, data de cadastro e separar a última tentativa da coleta bem-sucedida. Retornar a última leitura se a coleção for reduzida. | PrinterResponseDto ampliado. `{"id":42,"sectorId":8,"factoryId":1,"factoryName":"Sul","createdAt":"2026-10-01T08:00:00-03:00","lastAttemptAt":"2026-12-22T12:00:00-03:00","lastSuccessfulCollectionAt":"2026-12-22T12:00:00-03:00","lastReading":{"referenceDate":"2026-12-22","totalCounter":17200}}` |
| `GET /sector` | P1 | Página, `name?`, `factoryId?`, `active?`. | Expor `factoryId` em SectorResponseDto e preservar a lista completa de impressoras. Reutilizar o DTO em edição e pesquisa. | Página de setores. `{"content":[{"id":8,"factoryId":1,"printers":[]}],"number":0,"totalPages":1}` |
| `GET /factory` | P1 | `name?`, `active?`. | Retornar lista filtrada, inclusive em pesquisas com vários resultados. Preservar setores resumidos para o formulário. Coleção vazia com 200. | Lista de fábricas. `[{"id":1,"name":"Sul","sectors":[{"id":8,"name":"TI","active":true}]}]` |
| `PUT /printer/{id}` | P1 | Sem query. Corpo JSON de edição, por exemplo `{"name":"P42","ip":"192.0.2.42","mac":"02:00:00:00:00:42","serialNumber":"SN42","manufacturer":"HP","sectorId":8}`. | O mapper ignora setor e copia a comunidade. Validar o DTO, resolver setor no serviço, preservar comunidade omitida e rejeitar valor vazio. Tratar unicidade com 409 e excluir o próprio registro da busca de duplicidade, inclusive em edições de fábrica e setor. | Impressora atualizada sem segredo. `{"id":42,"name":"P42","sectorId":8,"active":true}` |
| `POST /counting` | P1 | Sem query e sem request body. | Entregar resumo real de processamento. Manter uma leitura por dia. Atualizar `collectedAt` também em recoletas bem-sucedidas, pois hoje só há `@PrePersist`. Usar o mesmo fuso do agendamento. Distinguir falha individual de falha da execução e não vazar exceções. | Resumo de execução. `{"executionId":17,"attempted":4,"successful":3,"failed":1,"failures":[{"printerId":42,"reason":"TIMEOUT"}]}` |