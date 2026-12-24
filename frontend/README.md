# PrintOps · Frontend

Interface interna em português para manter fábricas, setores e impressoras, acompanhar leituras SNMP e consultar os resultados disponibilizados pelo Spring Boot.

## Início rápido

Use Node.js 24.15 ou superior na linha 24 e npm 11. A suíte foi executada com Node.js 24.22.1. Na raiz do repositório, com a API Spring Boot acessível em `http://localhost:8080`, execute:

```sh
cd frontend
npm install
npm run dev
```

Abra o endereço local exibido pelo Vite, normalmente `http://localhost:5173`. O Vite escuta localmente por padrão. Não publique esta versão sem controle de acesso. O backend depende do banco e das configurações do perfil ativo. Ao iniciar o Java, considere que ele tem agendamento de coleta real habilitado.

O padrão `VITE_API_BASE_URL=/api` já está no cliente. Para substituir, copie `.env.example` para `.env.local`, altere a URL e reinicie o Vite. Qualquer variável `VITE_*` pode aparecer no pacote público. Não inclua segredos. O proxy de desenvolvimento em `vite.config.ts` remove `/api` e encaminha ao Spring sem context path. Ajuste o destino ali se mudar a porta local. Não há configuração de autenticação.

## Responsabilidades

O Spring Boot é a fonte dos dados, regras e resultados. O React controla a interface, a navegação, os formulários, a apresentação e o transporte HTTP. Nenhum cálculo de negócio, fechamento, comparação, agrupamento, ranking ou arquivo é produzido no navegador.

| Rota | Disponível hoje | Depende do backend |
| --- | --- | --- |
| `/` | Últimos registros ordenados pelo servidor, atualização e coleta manual. | Indicadores, evolução, ranking e consumo por setor. |
| `/printers` | Cadastro, edição, ativação, desativação, busca por nome, IP, fabricante, fábrica ou status e listagem paginada. | Filtros combinados. |
| `/printers/:id` | Dados de cadastro, fábrica, último registro por `collectedAt` e histórico na ordem recebida. | Indicadores e série individual. |
| `/occurrences` | Registro, listagem, resolução de ocorrências abertas, cancelamento e filtros por impressora, tipo, status ou data de criação. | Correções das consultas por impressora e por data e persistência da observação. |
| `/countings` | Leituras ordenadas por coleta mais recente, filtros por data e impressora, atualização e coleta manual com confirmação. | Correção da busca por impressora e data. |
| `/reports` | Seleção de tipo e estrutura da prévia. | Fechamento mensal, comparação de períodos, resultados, filtros e downloads de relatórios. |
| `/factories`, `/sectors` | Pesquisa, cadastro, edição, ativação, desativação e consulta dos vínculos pelo badge de quantidade. | Filtros combinados e identificação da fábrica por ID no setor. |

As opções sem contrato permanecem indisponíveis. As telas não chamam rotas sugeridas. O painel solicita uma página com até cinco registros de `/counting`, usando `sort=collectedAt,desc`. A data exibida é de registro. Uma recoleta no mesmo dia pode preservar o horário anterior.

### Integração

- O TanStack Query mantém dados em memória, com validade de dois minutos e invalidação após gravação. Apenas o tema e a expansão da barra lateral são persistidos localmente.
- Listagens paginadas usam a página solicitada e os metadados de `Page<T>` do Spring. A URL da interface começa em 1, a API em 0. Listas simples aparecem integralmente. A aplicação não percorre todas as páginas.
- Em Impressoras e Setores, a pesquisa por fábrica usa a lista de `GET /factory` e envia o nome ao endpoint paginado da tela. O servidor usa correspondência parcial nas duas consultas. Fábricas com nomes que contenham o nome selecionado podem aparecer nos resultados.
- Contagens abre a lista diretamente. A URL preserva `date` (AAAA-MM-DD), `q` (nome da impressora), `page` e `size`. A consulta com nome exige uma data e retorna um registro único, sem paginação. As demais usam `sort=collectedAt,desc`.
- A pesquisa aguarda 400 ms. Nome e IP usam chamadas próprias. A busca por fabricante envia o enum no caminho e mantém a paginação do Spring. A consulta de contagens por nome da impressora com data retornou HTTP 500 no ambiente local. A interface informa a falha. A pesquisa de fábrica por nome recebe um único objeto e pode falhar com mais de uma correspondência.
- Em Ocorrências, o contrato por data prevê uma lista simples. As demais pesquisas são paginadas. No ambiente verificado, os filtros por impressora e por data retornaram HTTP 500. O formulário oferece a primeira página de impressoras e a pesquisa por nome no servidor. O DTO permite observação de até 250 caracteres, mas o mapper atual ignora esse valor. Consulte [as pendências da API](BACKEND_REQUIREMENTS.md) antes da implantação.
- O cadastro de impressora usa os setores da fábrica selecionada. Na edição, a API exige o DTO com setor e o mapper ignora sua alteração. O formulário procura o vínculo explícito pelo ID da impressora entre os setores retornados pela busca de nome. Sem vínculo único o salvamento fica bloqueado. A comunidade deve ser digitada novamente.
- O POST de coleta não recebe corpo e não tem retentativa automática. O timeout do cliente é de cinco minutos. Após um timeout, confira os registros antes de tentar novamente. O agendamento Java é diário às 12h em America/Sao_Paulo.
- `reportService.ts` recebe um caminho relativo à API e solicita um Blob no tipo MIME do formato escolhido. O botão só é habilitado quando a integração fornece um caminho para aquele formato. Não há URL de relatório configurada. Para integrar o contrato definitivo, conecte a resposta de prévia aos botões e renderize diretamente os campos e totais recebidos. Aplique a mesma regra às séries do Recharts.

## Organização e stack

React, TypeScript strict, Vite e React Router. Tailwind CSS, componentes locais no padrão shadcn/ui com Radix UI, Inter, Lucide, Sonner e Recharts. Axios e TanStack Query para dados. React Hook Form e Zod para formulários. date-fns para datas. O download usa as APIs nativas Blob e URL.

| Caminho | Responsabilidade |
| --- | --- |
| `src/main.tsx`, `src/App.tsx` | Inicialização, cache e rotas carregadas sob demanda. |
| `src/pages`, `src/components` | Telas, layout, filtros, tabelas, gráficos, formulários e componentes de UI. |
| `src/types`, `src/services` | DTOs, paginação Spring, Axios, tradução de erros e chamadas por recurso. |
| `src/hooks`, `src/schemas` | Consultas, mutações, filtros na URL e validação. |
| `src/utils`, `src/lib` | Formatação de valores e classes CSS. |
| `src/styles.css`, `public` | Tokens, temas, responsividade e marca. |
| `src/test` | Vitest, Testing Library, testes de integração e dados exclusivos de teste. |

Use nomes em inglês no código e textos em pt-BR na interface. O alias `@/` aponta para `src/`. Preserve datas civis como strings ISO até a formatação. Centralize HTTP nos serviços, regras de negócio no Spring Boot e atualizações remotas nos hooks.

## Verificação e build

```sh
npm run lint
npm run test -- --run
npm run build
```

`npm run test` acompanha mudanças e `npm run format` aplica Prettier ao código. Os testes não exigem o Spring nem fazem coletas reais. Para instalação reprodutível em CI use `npm ci`. O build faz a verificação TypeScript e gera `dist/`.

## Proxy reverso de produção

Exemplo para o bloco `server` de um Nginx interno já protegido por TLS e controle de acesso. Copie o conteúdo de `dist/` para o diretório indicado. A barra final em `proxy_pass` remove o prefixo. O fallback de SPA permite acessar rotas diretamente.

```nginx
root /srv/printops;
location /api/ {
    proxy_pass http://127.0.0.1:8080/;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_read_timeout 310s;
    proxy_next_upstream off;
}
location / {
    try_files $uri $uri/ /index.html;
}
```

O principal limite de escala é o histórico integral embutido nas impressoras. Consulte [pendências do backend](BACKEND_REQUIREMENTS.md) para as demais limitações e propostas.