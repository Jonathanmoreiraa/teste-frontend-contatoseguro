# Plano de Implementação — Pessoas e Envolvimentos

## 1. Contexto e objetivo

Entregar ao membro de comitê o cadastro global de pessoas, a consulta e criação de vínculos por relato e a indicação de anonimato. Este plano executa o [Design Plan aprovado](design-plan.md) com base no [Mini PRD](../MINI_PRD.md), no [contrato da API](../API.md) e no [README](../README.md).

## 2. Pré-requisitos e dependências

- A implementação fica em `client/`. O back-end e seus contratos permanecem intactos. Usar React 19, TypeScript, React Router, Ant Design, Dayjs, Vite e pnpm já declarados no projeto.
- Reutilizar `client/src/domain/@shared/request.ts`, `service.type.ts` e `service.helper.ts` do mesmo diretório, além da tabela e do layout existentes. Os novos serviços retornam o envelope tipado ou erro. O código deve distinguir falhas de transporte do `statusCode` retornado pela API.
- A validação manual requer o ambiente local preparado conforme o README, com a interface em `https://localhost:5100` e a API em `http://localhost:8080`. Se o ambiente ainda não estiver pronto, executar manualmente `docker compose up -d` na raiz do repositório e acessar o container da API com `docker compose exec api bash`. No container, executar `composer install`, `composer run phinx:migrate` e `composer run phinx:seed` para preparar a base de desenvolvimento. Utilizar dados fictícios.

## 3. Estratégia de implementação

Registrar a linha de base em P0 antes de implementar. Entregar Pessoas primeiro, incluindo a integração inicial necessária. O detalhe de Relatos usa esse cadastro para criar vínculos. Após validar os fluxos obrigatórios, executar busca, edição de pessoas e cadastro pelo seletor na Fase 3. A C1 de Dashboard gerencial substitui a proposta de indicadores por papel e ocorre entre a Fase 3 e a Fase 4. As verificações são incrementais e culminam na revisão integrada e nas evidências.

Manter estado local às telas, serviços tipados por domínio e formulários do Ant Design. Aproveitar `findRecord` existente. Manter operações de consulta, cadastro e vínculo independentes, com nova tentativa dirigida à operação que falhou.

## 4. Fases e tarefas

Os caminhos de código são relativos à raiz do repositório. **Criar** indica arquivo proposto e **alterar** indica arquivo existente. Os procedimentos abaixo descrevem verificações futuras.

### Fase 0 — Linha de base

#### P0. Registrar o estado inicial

**Objetivo e cobertura:** identificar falhas preexistentes e estabelecer a referência para verificar regressões. **Dependências:** nenhuma. **Arquivos:** nenhum a criar ou alterar.

- [x] Consultar `git status --short --branch` na raiz e registrar alterações locais relevantes, preservando o trabalho existente.
- [x] Executar tipos, lint, testes e build conforme a seção 5. Registrar o resultado de cada comando e distinguir falhas observadas de verificações indisponíveis.
- [x] Verificar a abertura do Dashboard e os fluxos existentes de consulta, cadastro, edição e exclusão de Empresas e Relatos com dados fictícios. Se o ambiente de validação estiver indisponível, registrar a pendência até que os resultados da execução manual estejam disponíveis.

**Aceitação e verificação:** linha de base registrada com resultados e limitações. Problemas preexistentes fora do escopo não recebem correção automática. Impedimentos que inviabilizem a validação de um requisito ou a distinção de uma regressão bloqueiam o avanço até serem resolvidos.

### Fase 1 — Pessoa

#### P1. Contrato de Pessoas e normalização de CPF

**Objetivo e cobertura:** preparar cadastro e consulta global, com as regras do contrato. **Dependência:** P0.

**Criar:** `client/src/domain/person/person.type.ts`, `cpf.ts` e `cpf.test.ts` no mesmo diretório, e `client/src/domain/person/api/list-people.service.ts` e `create-person.service.ts` no mesmo diretório de API. **Reutilizar:** camada compartilhada de requisições.

- [x] Modelar pessoa com ID numérico, nome, CPF como string, e-mail, data de nascimento e metadados do contrato. Tipar o payload de cadastro com os quatro campos obrigatórios. Implementar `listPeople()` para `GET /people` e `createPerson(input)` para `POST /people`, lendo respectivamente `data.people` e `data.person` no sucesso.
- [x] Escrever primeiro os testes Vitest para `normalizeCpf(value: string): string | null`, cobrindo máscara, zeros à esquerda, espaços externos e rejeição de letras, pontuação fora da máscara ou comprimento incorreto. Executar `pnpm test` e confirmar que os novos casos falham pelo comportamento ainda ausente.
- [x] Implementar a normalização e executar novamente a suíte. Aceitar 11 dígitos ou máscara `000.000.000-00` após remover espaços das extremidades. Retornar os dígitos como string ou `null` para entrada inválida. Reusar a função na busca exata posterior. Evitar regras de dígitos verificadores e registros de payload em logs.

**Aceitação e verificação:** `pnpm test` e a verificação de tipos passam. As duas apresentações do mesmo CPF geram a mesma string de 11 dígitos, preservando zeros à esquerda.

#### P2. Tela Pessoas e formulário reutilizável

**Objetivo e cobertura:** cadastrar e consultar pessoas sem depender de empresas ou relatos. **Dependência:** P1.

**Criar:** `client/src/pages/People.page.tsx` e `client/src/domain/person/components/CreatePersonModal.tsx`. **Alterar:** `client/src/router.tsx` e `client/src/MainLayout.tsx`.

- [x] Expor `/people` no menu e apresentar os quatro campos em lista ou consulta a partir dela. Distinguir consulta em andamento, lista vazia e falha com nova tentativa.
- [x] Criar modal reutilizável com interface de abertura, fechamento e retorno da pessoa criada por `onCreated(person)`. Validar os quatro campos, usar CPF normalizado e formatar a data válida com Dayjs em `YYYY-MM-DD`. Bloquear envios simultâneos, tratar `409` no campo CPF, preservar valores nas falhas e fechar com feedback após sucesso.
- [x] Na tela Pessoas, incorporar a pessoa retornada à coleção por ID, sem depender de uma segunda consulta para torná-la visível. Manter rótulos e mensagens acessíveis.
- [x] Se o POST falhar ou ficar sem resposta conclusiva, informar que o cadastro não pôde ser confirmado, manter os campos no modal e permitir nova tentativa manual. Descartar os campos ao cancelar, fechar ou concluir o cadastro. Ao reabrir, exibir um formulário vazio.

**Aceitação e verificação:** no navegador, navegar até Pessoas, cadastrar um registro válido, confirmar sua presença e testar campo obrigatório ausente e CPF repetido com outra apresentação. O cadastro bem-sucedido aparece uma vez e a tentativa inválida mantém o formulário preenchido.

### Fase 2 — Envolvimento

#### E1. Detalhe, consulta de envolvidos e anonimato

**Objetivo e cobertura:** abrir e consultar um relato diretamente e apresentar a classificação fornecida pela API. **Dependência:** fase 1 concluída como marco de entrega. A consulta do detalhe usa apenas os contratos de Relatos e Envolvimentos.

**Criar:** `client/src/pages/RecordDetails.page.tsx`, `client/src/domain/record/involvement.type.ts` e `client/src/domain/record/api/list-involvements.service.ts`. **Alterar:** `client/src/router.tsx` e `client/src/domain/record/components/RecordsActionsCell.tsx`. **Reutilizar:** `client/src/domain/record/api/find-record.service.ts`.

- [x] Criar a rota `/records/:id`, adicionar ação com rótulo acessível na lista e oferecer retorno a `/records`. Validar o parâmetro como ID inteiro positivo antes de consultar.
- [x] Tipar os quatro valores do enum, a pessoa associada como potencialmente nula e `data.involvements` com `data.is_anonymous`. Consultar relato e envolvidos em paralelo, com estados independentes. Ignorar respostas de um ID anterior após navegação. Tratar relato inexistente com indicação de indisponibilidade e retorno.
- [x] Exibir contexto do relato, nome e papel dos envolvidos e o texto **Pessoa indisponível** quando a associação vier ausente. Mostrar o selo **Anônimo** ou **Identificado** exclusivamente a partir de `is_anonymous` de uma consulta válida. Em falha, indicar classificação indisponível e oferecer nova consulta.

**Aceitação e verificação:** abrir pela lista e pela URL direta, testar ID inválido ou inexistente e observar casos com lista vazia, só outros papéis e pelo menos um Relatante. Falha de consulta não produz um selo inferido. Editar e excluir continuam acessíveis na lista.

#### E2. Formulário de vínculo e tratamento de falhas

**Objetivo e cobertura:** criar vínculos respeitando a unicidade por relato e manter consistência entre gravação, opções e consulta. **Dependências:** P1 e E1.

**Criar:** `client/src/domain/record/api/create-involvement.service.ts` e `client/src/domain/record/components/InvolvementForm.tsx`. **Alterar:** `client/src/pages/RecordDetails.page.tsx`.

- [x] Carregar as opções via `GET /people` uma vez para o detalhe e oferecer nova tentativa se falhar. Exibir o formulário em uma seção própria logo abaixo de Envolvidos, com pessoa, os quatro papéis e confirmação explícita. Empilhar os campos em largura reduzida.
- [x] Derivar por `person_id` as opções desabilitadas e seus papéis atuais. Habilitar **Vincular pessoa** apenas com o relato atual disponível, consultas válidas de pessoas e envolvidos, pessoa selecionada presente e sem vínculo, papel válido e sem gravação em andamento. Lista vazia de envolvidos é válida. Se uma consulta falhar, preservar os campos e indicar como recuperar a disponibilidade. Enviar somente `person_id` e `type` em `POST /records/{record_id}/involvements`.
- [x] Em `409`, manter seleção e papel, explicar o conflito e oferecer atualização dos envolvidos. Se a seleção passar a estar desabilitada, exigir outra opção antes de reenviar. Em `404`, distinguir relato indisponível de pessoa indisponível pelos dados confirmados na resposta ou na consulta de recuperação. Atualizar as opções quando a pessoa deixar de existir e pedir nova seleção, preservando o papel.
- [x] Após confirmação do POST, informar sucesso e consultar novamente os envolvidos, mantendo o selo e a lista vinculados a essa consulta. Se a consulta falhar, indicar atualização pendente e oferecer repetição apenas do GET. Se o GET confirmar que o relato está indisponível, informar a confirmação anterior da gravação e oferecer o retorno à lista. Evitar repetir o POST para a seleção já salva. Em falha de envio sem confirmação, preservar o formulário.
- [x] Se o POST falhar ou ficar sem resposta conclusiva, informar que o vínculo não pôde ser confirmado e permitir nova tentativa explícita mantendo os campos. Se a API confirmar um conflito na nova tentativa, seguir o tratamento de `409`.

**Aceitação e verificação:** vincular pessoa existente, verificar nome e papel e confirmar que o primeiro Relatante muda o selo após o GET. Verificar opção desabilitada, conflito de outra sessão e sucesso de POST seguido de falha de GET. Repetir a consulta deve atualizar a tela sem novo POST.

Os itens marcados em E1 e E2 indicam implementação concluída. [ENV-001 a ENV-004](validation-evidence.md#épico-2--envolvimento) registram a validação dos fluxos principais, incluindo navegação rápida e falha no GET após gravação confirmada. [M3-002](validation-evidence.md#m3-002--cadastro-busca-e-confirmação-do-vínculo) cobre a falha no POST sem reenvio automático. A entrega controlada da resposta de um relato anterior após a resposta do relato atual integra REG-004.

### Fase 3 — Melhorias aprovadas

#### M1. Busca local e identificação de homônimos

**Objetivo e cobertura:** encontrar a pessoa certa com exposição mínima. **Dependências:** P2 e E2.

**Criar:** `client/src/domain/person/people-search.ts` e `people-search.test.ts` no mesmo diretório. **Alterar:** `client/src/pages/People.page.tsx`, `client/src/domain/record/components/InvolvementForm.tsx` e `client/src/domain/@shared/Table.tsx` para aceitar a mensagem de estado vazio da página.

- [x] Criar testes Vitest para nome, prefixo de CPF, CPF exato com e sem máscara, ausência de resultado e homônimos com sufixos distintos ou iguais.
- [x] Filtrar a coleção local por nome ou pelos dígitos iniciais do CPF usando P1 para normalização dos cadastros. Com 11 dígitos, a correspondência é exata. Distinguir busca sem resultados de cadastro vazio. Não enviar o termo de pesquisa à API nem registrá-lo em logs.
- [x] No seletor, mostrar o nome e o CPF parcialmente mascarado em todas as opções. Manter visíveis apenas os quatro últimos dígitos e orientar a busca exata pelo CPF quando houver colisão de sufixo ou dúvida.
- [x] Executar novamente a suíte após implementar a busca e a identificação de homônimos.

**Aceitação e verificação:** `pnpm test` passa. No navegador, os 11 dígitos identificam a opção correta mesmo com sufixo igual. Conferir a máscara parcial em todas as opções, inclusive para nomes únicos. A paginação visual opera sobre a coleção já recebida.

#### M2. Edição de pessoas

**Objetivo e cobertura:** corrigir o cadastro global exclusivamente na página Pessoas. **Dependências:** P2 para formulário e listagem, E2 para validar a preservação dos vínculos e aprovação de M1 para iniciar.

**Criar:** serviço tipado para `PUT /people/{id}`. **Alterar:** página Pessoas e formulário de P2 para compartilhar campos e validações.

- [x] Adicionar a ação com `EditOutlined` na tabela e abrir um modal com os dados atuais.
- [x] Validar e enviar os quatro campos conforme a API. Proteger contra submissões simultâneas e tratar o `409` de CPF no campo. Preservar os campos após falha e descartar alterações ao cancelar. Uma nova tentativa de gravação exige ação explícita.
- [x] Atualizar a lista com a pessoa retornada pela API, apresentar sucesso e fechar o modal.

**Aceitação e verificação:** editar os quatro campos, recarregar a listagem e verificar os dados. Validar CPF original aceito, CPF de outra pessoa rejeitado, cancelamento e campos obrigatórios. Consultar o relato novamente e verificar os dados da pessoa, o vínculo, o papel e o selo. Executar os comandos da seção 5.

#### M3. Cadastro de pessoa pelo relato

**Objetivo e cobertura:** cadastrar uma pessoa sem perder o contexto e sem criar vínculo automaticamente. **Dependências:** P2, E2 e M1 para integrar o fluxo de busca. Iniciar após aprovação de M2.

**Alterar:** `client/src/domain/record/components/InvolvementForm.tsx`. **Reutilizar:** `client/src/domain/person/components/CreatePersonModal.tsx` de P2.

- [x] Oferecer **Cadastrar pessoa** junto ao seletor e reutilizar o modal e o tratamento de erros de P2. Manter o formulário de vínculo montado, preservar seleção e papel ao cancelar e restaurar o foco ao fechar o modal.
- [x] Após confirmar o cadastro, incorporar a pessoa às opções por ID, limpar o filtro e selecioná-la, preservando o papel. Criar o vínculo somente após ação explícita e aplicar o tratamento de falhas de E2.
- [x] Concluir as verificações manuais de M3-001 e M3-002.

**Aceitação e verificação:** simular busca sem resultado, cancelamento, cadastro válido e CPF duplicado. Confirmar que o cadastro gera apenas a requisição de Pessoa, e que o POST de vínculo ocorre apenas na confirmação.

### Melhoria complementar — C1 (antes da Fase 4)

#### C1. Dashboard gerencial

**Objetivo e cobertura:** apresentar ao membro de comitê os totais de empresas, relatos e pessoas, a distribuição de relatos por status e a contagem por empresa. **Dependência:** Fase 3 concluída.

**Alterar** `client/src/pages/Dashboard.page.tsx`. **Criar** `client/src/pages/Dashboard.css`, `client/src/pages/dashboard-metrics.ts` e `client/src/pages/dashboard-metrics.test.ts`. Reutilizar os serviços de listagem, tipos, rótulos de status e componentes do Ant Design existentes.

- Consultar as três listagens em paralelo a cada entrada no Dashboard. Manter carregamento, sucesso, falha e nova tentativa independentes por consulta. Compartilhar a resposta de relatos entre o indicador e os gráficos.
- Agregar os relatos por status e empresa, com testes Vitest para dados vazios, diferentes distribuições, empresas sem relatos, empates e divergência na associação.
- Preservar a boas-vindas e o aviso de dados de exemplo. Exibir rótulos e quantidades em texto, rosca em SVG e barras horizontais em CSS, com paginação local de até oito empresas por página.

**Aceitação e verificação:** contagens consistentes com as listagens da API, estados distintos de vazio e falha, apresentação legível em larguras reduzidas e três GETs de listagem por entrada no Dashboard na configuração atual, com nova tentativa restrita à consulta afetada.

### Fase 4 — Qualidade e entrega

#### Q1. Revisão integrada do núcleo

**Objetivo e cobertura:** validar as cinco histórias e preservar os fluxos existentes. **Dependências:** P2 e E2 para o núcleo, M1 a M3 e C1 para os cenários complementares.

**Arquivos:** revisar os arquivos das fases anteriores e os fluxos existentes em `client/src/pages/Dashboard.page.tsx`, `Companies.page.tsx` e `Records.page.tsx`. Sem novos arquivos previstos nesta tarefa.

- [x] Executar as verificações automatizadas finais da seção 5.
- [x] Conferir teclado, foco, rótulos, mensagens, largura reduzida, privacidade, busca local e tráfego durante os cenários manuais.
- [x] Executar [REG-001 a REG-004](validation-evidence.md#testes-de-regressão), incluindo os fluxos de Empresas e Relatos e a atualização do Dashboard.

**Aceitação e verificação:** resultados registrados por cenário, sem falhas bloqueantes no núcleo. Regressões de navegação, contrato, privacidade ou fluxos existentes impedem a conclusão.

#### Q2. Consolidar evidências

**Objetivo e cobertura:** atender à entrega manual do README. **Dependências:** Q1 e verificações manuais e automatizadas das melhorias complementares.

**Atualizar:** [evidências de validação](validation-evidence.md) com os resultados de regressão e das verificações finais.

- [x] Consolidar o objetivo, os passos executados e os resultados dos cenários manuais, incluindo C1, com as evidências visuais disponíveis.
- [x] Consolidar os resultados da execução automatizada final na tabela de verificações.

**Aceitação e verificação:** as evidências permitem conferir cada história obrigatória e cada melhoria entregue. O preenchimento do formulário de encerramento é de responsabilidade do participante do teste técnico.

## 5. Estratégia de testes e qualidade

Executar em `client/` durante a implementação, com dependências do projeto disponíveis:

| Verificação | Comando ou procedimento | Resultado esperado |
| --- | --- | --- |
| Tipos do aplicativo | `pnpm exec tsc --noEmit -p tsconfig.app.json` | Sem erros. O `tsconfig.json` raiz usa referências com lista de arquivos vazia. |
| Lint | `pnpm run lint` | Sem erros de lint. |
| Testes unitários | `pnpm test` | Suíte completa aprovada, incluindo os casos de agregação do Dashboard. O Vitest usa ambiente Node. |
| Build | `pnpm run build` | TypeScript em modo build e bundle Vite concluídos. |
| Integração REST | No ambiente local, executar os fluxos no navegador e conferir método, payload, envelope e status na aba de rede. | Respostas de sucesso e conflitos são refletidos na interface. |
| Interface e regressão | Validar Q1 manualmente. Para falhas difíceis de reproduzir, usar bloqueio de requisição no navegador ou dois contextos independentes para induzir conflito. | Estados, foco, responsividade, atualização e caminhos existentes funcionam. |

Para reproduzir um conflito, carregar o detalhe em duas sessões, selecionar a mesma pessoa e confirmar primeiro em uma delas. Para isolar falha de atualização, simular a falha apenas no GET após o POST confirmado, com interceptação por método em uma sessão de validação. Bloquear indiscriminadamente a URL interromperia as duas chamadas, pois usam o mesmo caminho.

Em particular, validar navegação entre IDs com respostas fora de ordem, cadastro com CPF iniciado por zero, homônimos com sufixo igual, vínculo concorrente e falha de atualização depois de uma gravação confirmada. Esses casos tratam riscos específicos sem depender de uma nova infraestrutura de testes de interface.

No cadastro de Pessoas, simular uma falha de requisição e confirmar que os campos são preservados enquanto o modal estiver aberto, o reenvio exige ação explícita e a reabertura após fechar ou cancelar apresenta campos vazios. No vínculo de Envolvimento, simular POST sem confirmação, conferir que pessoa e papel permanecem selecionados e verificar que uma nova tentativa exige ação explícita. Se a nova tentativa retornar `409`, seguir o tratamento de conflito. A reconsulta após POST confirmado ou conflito repete apenas o GET. Na edição de Pessoas, verificar a preservação dos valores após falha e a nova tentativa explícita.

## 6. Rastreabilidade

| História do PRD | Tarefas | Aceitação essencial | Cenários |
| --- | --- | --- | --- |
| Pessoa 1 · Cadastrar | P1, P2, Q1 | Os quatro campos válidos geram cadastro visível. CPF repetido gera conflito claro. | PES-001 a PES-004, REG-004 |
| Pessoa 2 · Consultar | P2, E2, Q1 | A página consulta o cadastro global, e a pessoa existente pode ser selecionada no relato. | PES-001, ENV-001, REG-004 |
| Envolvimento 1 · Vincular | E2, Q1 | Há quatro papéis e confirmação explícita. A mesma pessoa é única por relato e pode participar de outro com papel distinto. | ENV-001 a ENV-004, REG-004 |
| Envolvimento 2 · Consultar | E1, E2, Q1 | A página apresenta nome e papel e distingue lista vazia de erro. | ENV-001, ENV-003, ENV-004, REG-004 |
| Envolvimento 3 · Ver anonimato | E1, E2, Q1 | O selo mostra a classificação da API para lista vazia, apenas outros papéis e inclusão do primeiro Relatante. | ENV-003, ENV-004, REG-004 |

M1 cobre busca e privacidade, M2 cobre edição e M3 cobre cadastro no detalhe. C1 cobre a visão gerencial do Dashboard. Q2 consolida as evidências da entrega.

## 7. Checkpoints

| Marco | Avançar quando | Bloqueia avanço |
| --- | --- | --- |
| P0 | Estado inicial e verificações disponíveis registrados, com pendências explicitadas. | Falha ou limitação que impeça validar um requisito ou distinguir uma regressão. |
| P1–P2 | Tipos e testes aplicáveis passam. Cadastro e consulta funcionam, incluindo conflito de CPF, nova tentativa manual após falha e limpeza do formulário ao fechar. | Payload incorreto, perda de zeros à esquerda, perda de campos durante uma falha com o modal aberto ou reaproveitamento indevido de campos ao reabrir. |
| E1–E2 | Detalhe, papéis, vínculo, disponibilidade do formulário, atualização após sucesso e anonimato estão verificados. | Envio com dados indisponíveis, vínculo repetido pela interface, selo inferido, resposta de outro relato ou reenvio automático após falha. |
| M1 | Busca local e CPF parcialmente mascarado em todas as opções, inclusive para sufixos iguais. | Exposição do CPF completo nas opções, requisição por termo ou opção vinculada habilitada. |
| M2 | Edição e persistência verificadas, com os vínculos preservados. | Perda de vínculo, conflito sem feedback ou dados divergentes após reconsulta. |
| M3 | Cadastro pelo relato verificado, com seleção automática e papel preservado. | Perda de estado, CPF duplicado sem feedback ou vínculo criado sem confirmação. |
| C1 | Indicadores e gráficos consistentes com a API, verificações automatizadas e cenários DASH-001 a DASH-006 registrados. | Contagem incorreta, falha exibida como zero, dados ilegíveis ou requisições redundantes na configuração atual. |
| Q1–Q2 | Qualidade, integração, regressões, cenários manuais e evidências concluídos. | Falha nos requisitos obrigatórios, regressão identificada ou falta de evidência. |

## 8. Critérios de conclusão

- [x] Cinco histórias do PRD atendidas e verificadas contra o Design Plan e os contratos da API.
- [x] Implementação contida em `client/`, preservação de `server/` em relação à base original, manifesto e lockfile do frontend preservados e decisões das melhorias complementares registradas.
- [x] M1, M2, M3 e C1 verificadas na regressão integrada, com indicadores e gráficos consistentes com as listagens da API.
- [x] Tipos, lint, testes e build aprovados. O build concluiu com aviso não bloqueante de tamanho de chunk.
- [x] Cenários manuais realizados e evidências registradas em Markdown.
- [x] Validações concluídas para entrega.

## 9. Riscos e questões pendentes

- O formulário compartilhado de cadastro e edição de Empresas valida o CNPJ como uma sequência de 14 dígitos, sem pontuação, para seguir a [regra do backend](../server/src/Services/CompanyService.php). A [revalidação de REG-002](validation-evidence.md#revalidação-do-formato-do-cnpj) confirmou o bloqueio da entrada com letra e a gravação com o CNPJ corrigido.
- Usar a linha de base de P0 para separar falhas preexistentes de regressões e identificar verificações pendentes.
- A validação REST depende da disponibilidade do ambiente local configurado conforme o README. Os casos de concorrência e falha após gravação requerem dados fictícios e condições controladas de teste.
- O [Design Plan](design-plan.md#9-riscos-e-mitigação) cobre latência, volume da consulta integral, privacidade e duplicidade. A execução deve confirmar as mitigações sem ampliar o contrato da API.
