# Plano de Implementação — Pessoas e Envolvimentos

## 1. Contexto e objetivo

Entregar ao membro de comitê o cadastro global de pessoas, a consulta e criação de vínculos por relato e a indicação de anonimato. Este plano executa o [Design Plan aprovado](design-plan.md) com base no [Mini PRD](../MINI_PRD.md), no [contrato da API](../API.md) e no [README](../README.md).

## 2. Pré-requisitos e dependências

- A implementação fica em `client/`. O back-end e seus contratos permanecem intactos. Usar React 19, TypeScript, React Router, Ant Design, Dayjs, Vite e pnpm já declarados no projeto.
- Reutilizar `client/src/domain/@shared/request.ts`, `service.type.ts` e `service.helper.ts` do mesmo diretório, além da tabela e do layout existentes. Os novos serviços retornam o envelope tipado ou erro. O código deve distinguir falhas de transporte do `statusCode` retornado pela API.
- A validação manual requer o ambiente local preparado conforme o README, com a interface em `https://localhost:5100` e a API em `http://localhost:8080`. Se o ambiente ainda não estiver pronto, executar manualmente `docker compose up -d` na raiz do repositório e acessar o container da API com `docker compose exec api bash`. No container, executar `composer install`, `composer run phinx:migrate` e `composer run phinx:seed` para preparar a base de desenvolvimento. Utilizar dados fictícios.

## 3. Estratégia de implementação

Registrar a linha de base em P0 antes de implementar. Entregar Pessoas primeiro, incluindo a integração inicial necessária. O detalhe de Relatos usa esse cadastro para criar vínculos. Após validar os fluxos obrigatórios, executar busca, edição de pessoas e cadastro pelo seletor na Fase 3. Indicadores por papel permanecem condicionais na Fase 4. As verificações são incrementais e culminam na revisão integrada e nas evidências.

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

Os itens marcados em E1 e E2 indicam implementação concluída. [ENV-001 a ENV-004](validation-evidence.md#épico-2--envolvimento) registram a validação dos fluxos principais. A simulação de POST sem confirmação e a navegação com respostas fora de ordem seguem sem execução registrada. A regressão completa e a validação integrada ficam para o encerramento em Q1–Q2.

### Fase 3 — Melhorias aprovadas

Executar M1, M2 e M3 nessa ordem. Cada melhoria reúne código, testes e evidências próprios e depende de validação manual, revisão de código, atualização da documentação e aprovação explícita antes de avançar.

#### M1. Busca local e identificação de homônimos

**Objetivo e cobertura:** encontrar a pessoa certa com exposição mínima. **Dependências:** P2 e E2.

**Criar:** `client/src/domain/person/people-search.ts` e `people-search.test.ts` no mesmo diretório. **Alterar:** `client/src/pages/People.page.tsx`, `client/src/domain/record/components/InvolvementForm.tsx` e `client/src/domain/@shared/Table.tsx` para aceitar a mensagem de estado vazio da página.

- [ ] Escrever primeiro os testes Vitest para nome, prefixo de CPF, CPF exato com e sem máscara, ausência de resultado e homônimos com sufixos distintos ou iguais. Executar `pnpm test` e confirmar a falha esperada dos novos casos.
- [x] Filtrar a coleção local por nome ou pelos dígitos iniciais do CPF usando P1 para normalização dos cadastros. Com 11 dígitos, a correspondência é exata. Distinguir busca sem resultados de cadastro vazio. Não enviar o termo de pesquisa à API nem registrá-lo em logs.
- [x] No seletor, mostrar o nome e o CPF parcialmente mascarado em todas as opções. Manter visíveis apenas os quatro últimos dígitos e orientar a busca exata pelo CPF quando houver colisão de sufixo ou dúvida.
- [ ] Executar novamente a suíte após implementar a busca e a identificação de homônimos. Paginação visual, se usada, opera sobre a coleção já recebida.

**Aceitação e verificação:** `pnpm test` passa. No navegador, os 11 dígitos identificam a opção correta mesmo com sufixo igual. Conferir a máscara parcial em todas as opções, inclusive para nomes únicos.

#### M2. Edição de pessoas

**Objetivo e cobertura:** corrigir o cadastro global exclusivamente na página Pessoas. **Dependências:** P2 para formulário e listagem, E2 para validar a preservação dos vínculos e aprovação de M1 para iniciar.

**Criar:** serviço tipado para `PUT /people/{id}`. **Alterar:** página Pessoas e formulário de P2 para compartilhar campos e validações.

- [ ] Adicionar a ação com `EditOutlined` na tabela e abrir um modal com os dados atuais.
- [ ] Validar e enviar os quatro campos conforme a API. Proteger contra submissões simultâneas e tratar o `409` de CPF no campo. Preservar os campos após falha e descartar alterações ao cancelar. Uma nova tentativa de gravação exige ação explícita.
- [ ] Atualizar a lista com a pessoa retornada pela API, apresentar sucesso e fechar o modal.

**Aceitação e verificação:** editar os quatro campos, recarregar a listagem e verificar os dados. Validar CPF original aceito, CPF de outra pessoa rejeitado, cancelamento e campos obrigatórios. Consultar o relato novamente e verificar os dados da pessoa, o vínculo, o papel e o selo. Executar os comandos da seção 5.

#### M3. Cadastro de pessoa pelo relato

**Objetivo e cobertura:** cadastrar uma pessoa sem perder o contexto e sem criar vínculo automaticamente. **Dependências:** P2, E2 e M1 para integrar o fluxo de busca. Iniciar após aprovação de M2.

**Alterar:** `client/src/pages/RecordDetails.page.tsx` e `client/src/domain/record/components/InvolvementForm.tsx`. **Reutilizar:** `client/src/domain/person/components/CreatePersonModal.tsx` de P2.

- [ ] Oferecer **Cadastrar pessoa** junto ao seletor e abrir o modal mantendo o formulário de vínculo montado. Preservar seleção e papel ao cancelar. Dar feedback no modal e restaurar o foco a um controle do formulário ao fechá-lo.
- [ ] Em sucesso, incorporar a pessoa criada às opções por ID, limpar eventual filtro que oculte a nova entrada e selecioná-la. Preservar o papel. Criar vínculo somente após ação explícita. Se esse POST falhar, manter a pessoa selecionada e o papel para recuperação.
- [ ] Reutilizar o tratamento de erros de cadastro de P2. Selecionar automaticamente a pessoa após confirmação do cadastro e manter a confirmação explícita do vínculo.

**Aceitação e verificação:** simular busca sem resultado, cancelamento, cadastro válido e CPF duplicado. Confirmar que o cadastro gera apenas a requisição de Pessoa, e que o POST de vínculo ocorre apenas na confirmação.

### Fase 4 — Qualidade, melhorias condicionais e entrega

#### Q1. Revisão integrada do núcleo

**Objetivo e cobertura:** validar as cinco histórias e preservar os fluxos existentes. **Dependências:** P2 e E2 para o núcleo, M1 a M3 para os cenários complementares.

**Arquivos:** revisar os arquivos das fases anteriores e os fluxos existentes em `client/src/pages/Dashboard.page.tsx`, `Companies.page.tsx` e `Records.page.tsx`. Sem novos arquivos previstos nesta tarefa.

- [ ] Executar as verificações automatizadas da seção 5 e os cenários da matriz e dos checkpoints. Conferir criação, consulta, edição e exclusão existentes em Empresas e Relatos com dados fictícios.
- [ ] Conferir teclado, foco, rótulos, mensagens, largura reduzida, ausência de dados pessoais em logs e evidências e comportamento com volume fictício representativo. Examinar requisições para confirmar que a lista de relatos não consulta envolvidos por linha.

**Aceitação e verificação:** resultados registrados por cenário, sem falhas bloqueantes no núcleo. Regressões de navegação, contrato, privacidade ou fluxos existentes impedem a conclusão.

#### C2. Indicadores por papel · opcional

**Objetivo:** facilitar a leitura dos papéis no detalhe, se houver valor após a validação. **Dependências:** núcleo validado em Q1 e decisão de incluir o opcional. **Alterar:** `client/src/pages/RecordDetails.page.tsx`.

- [ ] Derivar contagens dos vínculos já carregados, sem consulta adicional. Preservar a origem do selo em `is_anonymous`.

**Aceitação e verificação:** as contagens correspondem à lista disponível e refletem as atualizações confirmadas. O selo mantém a semântica da API.

#### Q2. Consolidar evidências

**Objetivo e cobertura:** atender à entrega manual do README. **Dependências:** Q1 e verificações das melhorias condicionais que forem incluídas.

**Criar na etapa de validação:** `docs/validation-evidence.md` como documentação de entrega. **Alterações de código:** nenhuma prevista.

- [ ] Registrar para cada cenário o que foi testado, passos, resultado esperado e resultado obtido. Se forem úteis, incluir capturas ou gravações da execução real com dados fictícios. Identificar melhorias condicionais executadas ou deixadas de fora.

**Aceitação e verificação:** as evidências permitem conferir cada história obrigatória e cada melhoria entregue. O preenchimento do formulário de encerramento é de responsabilidade do participante do teste técnico.

## 5. Estratégia de testes e qualidade

Executar em `client/` durante a implementação, com dependências do projeto disponíveis:

| Verificação | Comando ou procedimento | Resultado esperado |
| --- | --- | --- |
| Tipos do aplicativo | `pnpm exec tsc --noEmit -p tsconfig.app.json` | Sem erros. O `tsconfig.json` raiz usa referências com lista de arquivos vazia. |
| Lint | `pnpm run lint` | Sem erros de lint. |
| Testes unitários | `pnpm test` | Suíte existente e testes de CPF e busca passam. O Vitest usa ambiente Node. |
| Build | `pnpm run build` | TypeScript em modo build e bundle Vite concluídos. |
| Integração REST | No ambiente local, executar os fluxos no navegador e conferir método, payload, envelope e status na aba de rede. | Respostas de sucesso e conflitos são refletidos na interface. |
| Interface e regressão | Validar Q1 manualmente. Para falhas difíceis de reproduzir, usar bloqueio de requisição no navegador ou dois contextos independentes para induzir conflito. | Estados, foco, responsividade, atualização e caminhos existentes funcionam. |

Para reproduzir um conflito, carregar o detalhe em duas sessões, selecionar a mesma pessoa e confirmar primeiro em uma delas. Para isolar falha de atualização, simular a falha apenas no GET após o POST confirmado, com interceptação por método em uma sessão de validação. Bloquear indiscriminadamente a URL interromperia as duas chamadas, pois usam o mesmo caminho.

Em particular, validar navegação entre IDs com respostas fora de ordem, cadastro com CPF iniciado por zero, homônimos com sufixo igual, vínculo concorrente e falha de atualização depois de uma gravação confirmada. Esses casos tratam riscos específicos sem depender de uma nova infraestrutura de testes de interface.

No cadastro de Pessoas, simular uma falha de requisição e confirmar que os campos são preservados enquanto o modal estiver aberto, o reenvio exige ação explícita e a reabertura após fechar ou cancelar apresenta campos vazios. No vínculo de Envolvimento, simular POST sem confirmação, conferir que pessoa e papel permanecem selecionados e verificar que uma nova tentativa exige ação explícita. Se a nova tentativa retornar `409`, seguir o tratamento de conflito. A reconsulta após POST confirmado ou conflito repete apenas o GET. Na edição de Pessoas, verificar a preservação dos valores após falha e a nova tentativa explícita.

## 6. Rastreabilidade

| História do PRD | Tarefas | Aceitação essencial |
| --- | --- | --- |
| Pessoa 1 · Cadastrar | P1, P2, Q1 | Os quatro campos válidos geram cadastro visível. CPF repetido gera conflito claro. |
| Pessoa 2 · Consultar | P2, E2, Q1 | A página consulta o cadastro global, e a pessoa existente pode ser selecionada no relato. |
| Envolvimento 1 · Vincular | E2, Q1 | Há quatro papéis e confirmação explícita. A mesma pessoa é única por relato e pode participar de outro com papel distinto. |
| Envolvimento 2 · Consultar | E1, E2, Q1 | A página apresenta nome e papel e distingue lista vazia de erro. |
| Envolvimento 3 · Ver anonimato | E1, E2, Q1 | O selo mostra a classificação da API para lista vazia, apenas outros papéis e inclusão do primeiro Relatante. |

M1 cobre busca e privacidade, M2 cobre edição e M3 cobre cadastro no detalhe. C2 permanece opcional. Q2 consolida as evidências da entrega.

## 7. Checkpoints

| Marco | Avançar quando | Bloqueia avanço |
| --- | --- | --- |
| P0 | Estado inicial e verificações disponíveis registrados, com pendências explicitadas. | Falha ou limitação que impeça validar um requisito ou distinguir uma regressão. |
| P1–P2 | Tipos e testes aplicáveis passam. Cadastro e consulta funcionam, incluindo conflito de CPF, nova tentativa manual após falha e limpeza do formulário ao fechar. | Payload incorreto, perda de zeros à esquerda, perda de campos durante uma falha com o modal aberto ou reaproveitamento indevido de campos ao reabrir. |
| E1–E2 | Detalhe, papéis, vínculo, disponibilidade do formulário, atualização após sucesso e anonimato estão verificados. | Envio com dados indisponíveis, vínculo repetido pela interface, selo inferido, resposta de outro relato ou reenvio automático após falha. |
| M1 | Busca local e CPF parcialmente mascarado em todas as opções, inclusive para sufixos iguais. | Exposição do CPF completo nas opções, requisição por termo ou opção vinculada habilitada. |
| M2 | Edição e persistência verificadas, com os vínculos preservados. | Perda de vínculo, conflito sem feedback ou dados divergentes após reconsulta. |
| M3 | Cadastro pelo relato verificado, com seleção automática e papel preservado. | Perda de estado, CPF duplicado sem feedback ou vínculo criado sem confirmação. |
| Q1–Q2 | Qualidade, integração, regressões, cenários manuais e evidências concluídos. | Falha nos requisitos obrigatórios, regressão identificada ou falta de evidência. |

## 8. Critérios de conclusão

- [ ] Cinco histórias do PRD atendidas e verificadas contra o Design Plan e os contratos da API.
- [ ] Implementação contida em `client/`, sem alterações em `server/`, e decisões condicionais registradas.
- [ ] Tipos, lint, testes e build concluídos, com regressões identificadas resolvidas.
- [ ] Cenários manuais realizados e evidências registradas em Markdown.
- [ ] Verificações que dependem de execução manual concluídas somente após confirmação dos resultados obtidos.
- [ ] Entrega pronta para o preenchimento do formulário obrigatório de encerramento pelo participante do teste técnico.

## 9. Riscos e questões pendentes

- Usar a linha de base de P0 para separar falhas preexistentes de regressões e identificar verificações pendentes.
- A validação REST depende da disponibilidade do ambiente local configurado conforme o README. Os casos de concorrência e falha após gravação requerem dados fictícios e condições controladas de teste.
- O [Design Plan](design-plan.md#9-riscos-e-mitigação) cobre latência, volume da consulta integral, privacidade e duplicidade. A execução deve confirmar as mitigações sem ampliar o contrato da API.
