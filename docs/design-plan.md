# Plano de Design

## 1. Contexto

O membro de comitê recebe, registra e investiga relatos. Hoje o front-end permite gerenciar empresas e relatos, mas não oferece um cadastro central de pessoas nem mostra quem participou de cada caso. Com isso, o contexto necessário à investigação pode ficar disperso. O [Mini PRD](../MINI_PRD.md) separa o cadastro global de pessoas dos vínculos que descrevem a participação delas em cada relato.

## 2. Objetivos

- Permitir que o comitê cadastre e consulte pessoas para reutilizá-las em diferentes relatos.
- Registrar e consultar quem está envolvido em cada relato e em qual papel.
- Tornar a classificação de anonimato visível no contexto do caso, sem exigir que o usuário inspecione os papéis individualmente.

## 3. Entendimento dos requisitos

### 3.1. Requisitos funcionais do PRD

O épico Pessoa exige cadastro e consulta independentes de um relato. O épico Envolvimento exige criação e consulta de vínculos e indicação clara de anonimato. O PRD deixa em aberto onde essas informações aparecem e como o usuário navega até elas.

### 3.2. Qualidades da experiência

O PRD pede facilidade de consulta no trabalho diário. Como decisões de design, a interface terá estados visíveis de carregamento, sucesso, erro e ausência de dados, navegação por teclado e organização que se adapta a telas estreitas.

### 3.3. Regras de negócio e de contrato

- Pessoa pertence ao sistema, sem associação a uma empresa. Nome completo, CPF, e-mail e data de nascimento são obrigatórios. CPF é único no sistema e a API exige exatamente 11 dígitos.
- Uma pessoa pode aparecer uma vez por relato, inclusive se for selecionada com um papel diferente. Ela pode participar de outros relatos com outros papéis.
- Os papéis aceitos são Relatante (`whistleblower`), Testemunha (`witness`), Vítima (`victim`) e Denunciado (`denounced`).
- O relato é anônimo quando não há envolvido do tipo Relatante, inclusive quando a lista está vazia ou contém apenas outros papéis. A API calcula a classificação a partir dos vínculos.

### 3.4. Restrições

A implementação futura fica em `client/`, preserva `server/` e segue a [API existente](../API.md). O design usa as dependências atuais. O [README](../README.md) exige validação manual, evidências em Markdown e formulário final. O plano de implementação é opcional e fica para uma etapa separada.

## 4. Escopo

| Prioridade | Conteúdo |
| --- | --- |
| Obrigatório pelo PRD | Cadastro e consulta de pessoas, criação e consulta de vínculos e indicação de anonimato. |
| Melhorias complementares · Fase 3 | M1: busca por nome ou CPF e identificação de homônimos. M2: edição na página Pessoas. M3: cadastro pelo seletor do relato com seleção automática. |
| Melhoria complementar · Antes da Fase 4 | C1: Dashboard gerencial com totais de empresas, relatos e pessoas, distribuição de relatos por status e contagem por empresa. |
| Fora do escopo | Exclusão de pessoas, remoção ou troca de papel de vínculos, selo de anonimato na listagem geral, fluxo completo de investigação, autenticação e controle de acesso, notificações externas e aplicativo móvel. |

## 5. Solução existente

O front-end é uma SPA em React 19, TypeScript, Ant Design, React Router e Vite. O [roteador](../client/src/router.tsx) reúne Dashboard, Empresas e Relatos no layout compartilhado. A rota `/records` abre a lista. O detalhe individual será uma nova rota de front-end.

Empresas e Relatos separam páginas, componentes de formulário, tipos e serviços por domínio. Os contextos locais coordenam listas e modais. A camada compartilhada oferece tabela, layout, requisições e tratamento de respostas. Esses padrões servem de base para Pessoas e Envolvimentos.

## 6. Design da solução

### 6.1. Telas e navegação

**Pessoas** entra no menu principal. A tela lista pessoas, permite consultar os dados de contato e abre o formulário de cadastro. A busca local por nome ou CPF ajuda a localizar cadastros.

A ação de edição fica na tabela de Pessoas e abre um modal com os quatro campos atuais do cadastro. Após confirmar o PUT, a listagem usa a pessoa retornada pela API. A edição preserva o identificador e os vínculos existentes.

**Relatos** mantém a listagem e oferece a ação de abrir o caso. O detalhe em `/records/:id` pode ser acessado diretamente e oferece retorno à lista. O cabeçalho apresenta o contexto do relato e o selo **Anônimo** ou **Identificado**. A seção **Envolvidos** apresenta a lista com nome e papel. Logo abaixo, a seção **Vincular pessoa** apresenta os campos **Pessoa** e **Tipo de envolvimento** e a ação de confirmação.

### 6.2. Cadastro pelo relato

Se a pessoa não aparecer no seletor, o usuário pode acionar **Cadastrar pessoa** junto ao campo. O modal reutiliza o formulário da tela Pessoas. Após a API confirmar o cadastro, o modal fecha e a pessoa retornada é incluída nas opções e selecionada. A tela preserva o contexto do relato e o papel preenchido. Cancelar o modal preserva os valores anteriores. O vínculo depende da ação explícita **Vincular pessoa**.

### 6.3. Responsabilidades e estado

As páginas coordenam navegação, carregamento e atualizações. O formulário de Pessoa concentra os campos e validações comuns às duas entradas. O formulário de vínculo mantém seleção e papel na página de detalhe. Serviços tipados isolam os contratos HTTP. O catálogo local de opções recebe a pessoa criada, enquanto a lista de envolvidos e o selo vêm da consulta de vínculos. O estado fica nas telas e nos componentes que o utilizam.

No seletor, pessoas já vinculadas ao relato ficam visíveis e desabilitadas, com o papel atual em texto, como **Já vinculada como Testemunha**. A indicação usa o `person_id` dos vínculos carregados. Se outra sessão criar o vínculo antes da confirmação, a API pode retornar `409`. Nesse caso, preservar os campos e oferecer a atualização dos envolvidos. A API continua sendo a fonte de verdade.

### 6.4. Integração com a API

| Operação | Contrato |
| --- | --- |
| Consultar pessoas e preencher o seletor | `GET /people`. A resposta contém `data.people`. |
| Cadastrar pessoa | `POST /people` com `name`, `cpf`, `email` e `birth_date` em `YYYY-MM-DD`. Usar `data.person` para atualizar a lista ou o seletor. |
| Consultar o relato | `GET /records/{id}`. A resposta contém `data.record`. |
| Consultar envolvidos e anonimato | `GET /records/{record_id}/involvements`. A resposta contém `data.involvements` e `data.is_anonymous`. Pode ser chamada em paralelo com a consulta do relato. |
| Criar vínculo | `POST /records/{record_id}/involvements` com `person_id` e `type`. Após sucesso, consultar novamente os envolvidos para atualizar a lista e o selo. |
| Editar pessoa | `PUT /people/{id}` com os quatro campos do cadastro, CPF completo como string de 11 dígitos e data em `YYYY-MM-DD`. Atualizar a lista com `data.person` após sucesso. |

O controlador de `GET /people` não lê filtros nem parâmetros de paginação e o serviço retorna a coleção inteira com `Person::all()`. A busca por nome ou CPF é local. A paginação visual, se usada, limita as linhas exibidas, mas a transferência e o processamento no navegador ainda crescem com o cadastro. Busca e paginação no servidor dependem de uma evolução futura do contrato.

### 6.5. Validação, erros e feedback

Validar preenchimento, formato de CPF e e-mail, data válida, seleção de pessoa e papel permitido. A API é a autoridade para unicidade. Tratar separadamente o `409` de CPF e de vínculo duplicado. Para `404` de relato, informar que o caso não está disponível e oferecer retorno. Se a pessoa selecionada deixou de existir, informar a falha e permitir atualizar as opções. Erros de validação ou de rede preservam o formulário.

No cadastro, o campo de CPF descarta caracteres não numéricos na digitação ou colagem, aplica a máscara `000.000.000-00` e limita a entrada a 11 dígitos. O envio exige 11 dígitos e preserva zeros à esquerda. A busca compara os dígitos iniciais informados com o CPF normalizado, com ou sem máscara. Com 11 dígitos, a correspondência é exata. A API verifica formato e unicidade, sem exigir dígitos verificadores.

Exibir carregamento e impedir envios repetidos enquanto cada operação estiver pendente. Distinguir lista vazia, busca sem resultados e erro de consulta. Sem uma resposta de envolvidos, a classificação fica indisponível. Se o vínculo for salvo mas a atualização falhar, informar o sucesso do vínculo e oferecer nova consulta, evitando repetir o cadastro.

No cadastro de Pessoas, preservar os campos em falhas de validação ou de requisição enquanto o modal estiver aberto e permitir nova tentativa manual. Ao cancelar, fechar ou concluir o cadastro com sucesso, descartar os campos. Uma nova abertura inicia um formulário vazio.

Se um vínculo existente vier sem os dados da pessoa, manter o papel visível e exibir **Pessoa indisponível**. O selo continua seguindo `is_anonymous` da API.

### 6.6. Usabilidade, acessibilidade e responsividade

Usar rótulos visíveis, mensagens associadas aos campos e selo com texto. Manter navegação por teclado e restaurar o foco a um controle do formulário ao fechar o modal. Em telas estreitas, empilhar os campos e preservar o acesso às ações e aos dados essenciais. O menu compartilhado recolhe automaticamente abaixo de 768 px e pode ser expandido ou recolhido por um botão operável por teclado. As tabelas de Relatos e Empresas usam rolagem horizontal interna para preservar o acesso às colunas e ações quando o espaço é reduzido.

### 6.7. Privacidade e exposição de dados pessoais

Na lista de envolvidos, mostrar nome e papel. Em todas as opções do seletor, priorizar o nome e exibir o CPF como informação secundária, com a máscara `***.***.*00-00` e apenas os quatro últimos dígitos visíveis. Se o sufixo coincidir ou for insuficiente para confirmar a identidade, buscar pelos 11 dígitos, com ou sem máscara. O CPF digitado filtra as opções localmente. Os demais dados ficam disponíveis no contexto do cadastro de Pessoas.

Essa escolha reduz a exposição visual. Como a API envia os campos completos ao navegador, ela não restringe o acesso aos dados da resposta. Usar dados fictícios nas evidências de validação.

### 6.8. Dashboard gerencial

A C1 de Dashboard gerencial substitui a proposta de indicadores por papel no detalhe do relato. A página inicial preserva a mensagem de boas-vindas e o aviso sobre dados de exemplo. Abaixo, apresenta três indicadores compactos e dois cartões de gráfico, dispostos lado a lado quando houver largura suficiente.

Os totais correspondem ao tamanho das coleções completas de `GET /companies`, `GET /records` e `GET /people`. As listagens excluem registros removidos logicamente. O total de relatos inclui os arquivados. As três consultas são iniciadas em paralelo na entrada ou no retorno ao Dashboard. A distribuição por status e a contagem por empresa compartilham a mesma resposta de relatos. O indicador de pessoas mantém somente a contagem em estado.

A rosca em SVG utiliza os quatro status do contrato e os rótulos existentes no frontend. A legenda apresenta rótulos e quantidades em texto. O gráfico de barras horizontais usa `company_id` para associar relatos a empresas, com ordenação decrescente pela quantidade e desempate por nome e identificador. A paginação local exibe até oito empresas por página, com escala constante e quantidades visíveis, inclusive para empresas sem relatos quando a coleção de relatos contém dados. SVG e CSS atendem ao desenho com as dependências atuais.

Cada consulta tem estados próprios de carregamento, sucesso e falha. O valor zero depende de uma consulta bem-sucedida. Os gráficos distinguem ausência de dados de indisponibilidade e mantêm a informação em texto. Se as coleções de empresas e relatos divergirem na associação por identificador, o gráfico de barras sinaliza a inconsistência até uma nova consulta. A API entrega coleções completas, portanto o volume das respostas cresce com os cadastros. A paginação limita a exibição no navegador.

## 7. Rastreabilidade dos requisitos

| História do PRD | Tela ou componente | Endpoint | Critério de aceitação |
| --- | --- | --- | --- |
| Pessoa 1 · Cadastrar | Pessoas e formulário de cadastro | `POST /people` | Cadastro válido aparece na lista. Campos inválidos recebem feedback. Um CPF existente é rejeitado com mensagem clara. |
| Pessoa 2 · Consultar | Lista Pessoas e seletor no detalhe | `GET /people` | O usuário encontra os dados de contato e consegue selecionar uma pessoa existente para reutilizá-la. |
| Envolvimento 1 · Vincular | Formulário no detalhe | `POST /records/{record_id}/involvements` | O usuário escolhe um dos quatro papéis, confirma e vê o vínculo salvo. Duplicatas no mesmo relato são rejeitadas. A mesma pessoa pode aparecer em outro relato com papel diferente. |
| Envolvimento 2 · Consultar | Seção Envolvidos no detalhe | `GET /records/{record_id}/involvements` | A lista apresenta as pessoas e seus papéis no relato aberto, com estado explícito quando vazia. |
| Envolvimento 3 · Ver anonimato | Selo no cabeçalho | `GET /records/{record_id}/involvements` | Sem relatante, o selo mostra **Anônimo**, inclusive se houver outros papéis. Após salvar o primeiro relatante e atualizar a consulta, mostra **Identificado**. |

## 8. Decisões e justificativas

| Decisão | Alternativa considerada | Justificativa e contrapartida |
| --- | --- | --- |
| Abrir página dedicada | Painel lateral na lista | Uma rota própria permite acesso direto e dá espaço para contexto, selo e envolvidos. Exige navegação de retorno. |
| Exibir formulário de vínculo na página | Abrir o formulário em modal | Facilita consultar os envolvidos enquanto se preenche o vínculo. Ocupa espaço na seção, mas evita alternar entre dois modais. |
| Permitir cadastro pelo seletor, preservando confirmação | Exigir ida à tela Pessoas ou criar vínculo junto com a pessoa | Evita perder contexto e permite conferir o papel antes de salvar. Cada gravação tem seu próprio resultado e feedback. |
| Priorizar cadastro e consulta de pessoas | Incluir imediatamente todas as operações da API | Edição corrige dados reutilizados e agrega valor como complemento. Exclusão e remoção ampliariam o escopo e introduziriam casos de integridade adicionais. |
| Mostrar anonimato no detalhe | Exibir um selo por linha da lista | O detalhe usa a resposta já necessária para mostrar envolvidos. A lista exigiria consultas adicionais por relato. |

## 9. Riscos e mitigação

| Risco | Probabilidade | Impacto | Mitigação |
| --- | --- | --- | --- |
| CPF ou vínculo já cadastrado, inclusive por outra sessão | Média | Médio | Desabilitar no seletor os vínculos conhecidos e tratar o `409` da API preservando a entrada. |
| Vínculo com a pessoa errada por homonímia | Média | Alto | Mostrar o CPF parcialmente mascarado no seletor e permitir busca exata quando os sufixos coincidirem. |
| Exposição visual desnecessária de dados pessoais | Média | Alto | Limitar os campos exibidos por contexto e usar dados fictícios nas evidências. |
| Aumento do tempo de carregamento e busca conforme o cadastro cresce | Média com crescimento | Médio | Observar o comportamento com volume representativo e registrar a limitação da consulta integral. |
| Cadastro da pessoa funciona e vínculo falha depois | Média | Médio | Exibir os resultados separadamente e manter a pessoa selecionada para nova tentativa de vínculo. |
| Atualização após gravar falha | Média | Médio | Distinguir gravação concluída de consulta indisponível e permitir repetir apenas a consulta. |
| Exclusão lógica seguida de nova inclusão conflita com índice único | Baixa no escopo proposto | Alto se a remoção for incluída | Manter remoção fora do escopo. Avaliar o comportamento se essa decisão for reaberta. |
| Latência percebida no detalhe | Média | Médio | Buscar relato e envolvidos em paralelo, mostrar estados por seção e evitar consultas de envolvidos por linha na lista. |

As probabilidades são estimativas de design. O risco de exclusão deriva da combinação entre [exclusão lógica](../server/src/Models/Involvement.php) e [índice único](../server/db/migrations/20260610000003_involvement.php).

## 10. Estratégia de validação

Na validação manual futura, cobrir cadastro e consulta de pessoa, CPF duplicado, dados obrigatórios ausentes, criação e consulta de vínculo, duplicata no mesmo relato e reutilização em outro relato com papel diferente. Conferir o anonimato em três condições: lista vazia, apenas papéis diferentes de Relatante e inclusão do primeiro Relatante.

Para o atalho de cadastro, verificar cancelamento, erro de CPF, seleção automática após sucesso, preservação do papel, confirmação explícita e recuperação de falha no vínculo. Verificar também acesso direto a um relato inexistente, falha ao carregar ou atualizar a lista, navegação por teclado e uso em largura reduzida. Na edição, validar campos obrigatórios, cancelamento, persistência após recarregar, CPF original aceito e conflito de CPF de outra pessoa. Consultar novamente o relato e conferir os dados atualizados e a preservação dos vínculos.

Conferir CPF com e sem máscara, zero à esquerda, entrada inválida e duplicidade após normalização. Verificar homônimos com sufixos distintos e iguais, busca pelo CPF sem exibi-lo no resultado e ausência de campos desnecessários no seletor e na lista de envolvidos. Conferir se uma pessoa já vinculada aparece desabilitada com o papel legível e se um `409` por dados desatualizados preserva os campos e permite atualizar a lista. Com volume fictício representativo, observar o carregamento do cadastro e a resposta da busca local.

No Dashboard, comparar os totais e distribuições com as listagens, conferir a atualização ao retornar após operações de cadastro e verificar o isolamento de falhas, a paginação local e a legibilidade por teclado e em largura reduzida.

Registrar cada cenário executado em Markdown com o que foi testado, passos, resultado esperado e resultado obtido. Capturas e gravações são opcionais, com evidência visual por épico recomendada pelo README. Preencher o formulário obrigatório no encerramento do teste técnico.

## 11. Premissas e questões pendentes

- Os resultados de execução são mantidos nas [evidências de validação](validation-evidence.md).
- O PRD deixa aberta a posição do indicador de anonimato. A decisão aprovada coloca o indicador no detalhe do relato.
- A edição de pessoas está aprovada para a Fase 3.
- A C1 de Dashboard gerencial ocorre após a Fase 3 e antes da revisão integrada da Fase 4.
