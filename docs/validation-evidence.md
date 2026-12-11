# Evidências de Validação

Este documento reúne as verificações da linha de base e as evidências de validação dos requisitos do [Mini PRD](../MINI_PRD.md), conforme as orientações do [README](../README.md). Para cada teste funcional, o registro inclui cenário, passos executados, resultado esperado, resultado obtido, status e evidências disponíveis. Os testes manuais utilizam dados fictícios.

As evidências visuais são armazenadas em `docs/evidences/`, organizadas por categoria de validação. Os arquivos seguem o padrão de nomenclatura `IDENTIFICADOR-SEQUÊNCIA-DESCRIÇÃO.png`, como `PES-001-02-success.png`.

As capturas disponíveis são referenciadas no respectivo cenário por meio de caminhos relativos, acompanhadas de texto alternativo descritivo e legendas, quando pertinentes.

## Fase 0 — Linha de base (P0)

As verificações abaixo foram executadas antes da implementação dos épicos. Os comandos Docker foram executados na raiz do repositório.

| Verificação | Execução | Resultado esperado | Resultado obtido |
| --- | --- | --- | --- |
| Ambiente · `docker compose up -d` | Executada | Quatro serviços iniciados | Aprovada. Database, API, frontend e Nginx iniciaram. |
| Tipos · `docker compose exec frontend pnpm exec tsc --noEmit -p tsconfig.app.json` | Executada | Sem erros de tipos | Reprovada. Quatro erros preexistentes `TS2345` em `client/src/domain/@shared/service.helper.test.ts`, nas linhas 43, 58, 74 e 91. O mock não satisfaz `useAppProps`. |
| Lint · `docker compose exec frontend pnpm run lint` | Executada | Sem erros de lint | Aprovada. Nenhum erro reportado. |
| Vitest · `docker compose exec frontend pnpm test` | Executada | Suíte existente aprovada | Aprovada. 1 arquivo e 7 de 7 testes passaram. |
| Build · `docker compose exec frontend pnpm run build` | Executada | Compilação TypeScript e bundle Vite concluídos | Reprovada. Código de saída 2, com os mesmos quatro erros. O processo parou no `tsc -b`, antes do Vite. |

### Inconsistência identificada e correção realizada

O helper `handleServiceError` exigia o tipo completo `useAppProps`, embora utilizasse apenas `notification.error`. O objeto simulado no teste não implementava todos os membros exigidos. A assinatura do helper foi restringida ao método utilizado, preservando sua tipagem do Ant Design. O mock foi ajustado ao contrato e as asserções foram mantidas.

### Verificação após a correção

Os comandos abaixo foram executados na raiz do repositório, com o serviço `frontend` ativo.

| Verificação e procedimento | Resultado esperado | Resultado obtido | Status |
| --- | --- | --- | --- |
| Tipos · `docker compose exec frontend pnpm exec tsc --noEmit -p tsconfig.app.json` | Verificação concluída sem erros de tipos | Comando concluído sem diagnósticos do TypeScript. | Aprovada |
| Lint · `docker compose exec frontend pnpm run lint` | Verificação concluída sem erros de lint | Nenhum erro reportado. | Aprovada |
| Vitest · `docker compose exec frontend pnpm test` | Sete testes existentes aprovados | 1 arquivo e 7 de 7 testes aprovados. | Aprovada |
| Build · `docker compose exec frontend pnpm run build` | Compilação TypeScript e bundle Vite concluídos | `tsc -b` concluiu sem os erros anteriores. Vite gerou os artefatos em 5 min 25 s. O bundle JavaScript principal tinha 1.114,04 kB minificado e 353,37 kB com gzip. | Aprovada com aviso |

O Vite emitiu um aviso de tamanho para chunks acima de 500 kB após minificação. O aviso não interrompeu o build.

### Validação funcional da linha de base

#### BASE-001 — Abertura do Dashboard

- **Objetivo:** verificar a abertura da tela inicial.
- **Pré-condições:** front-end local disponível.
- **Procedimento previsto:** acessar `https://localhost:5100`.
- **Passos executados:** acesso a `https://localhost:5100`.
- **Resultado esperado:** Dashboard exibido.
- **Resultado obtido:** Dashboard exibido com a mensagem de boas-vindas e o aviso sobre dados de exemplo.
- **Status:** Aprovado.
- **Evidências:**

![Dashboard carregado no ambiente local](./evidences/base/BASE-001-dashboard.png)

#### BASE-002 — Gerenciamento de Empresas

- **Objetivo:** verificar as operações existentes de Empresas.
- **Pré-condições:** ambiente local disponível e dados fictícios para o cadastro.
- **Procedimento previsto:** abrir Empresas, consultar a listagem, cadastrar e editar uma empresa fictícia e verificar a exclusão. Se a empresa for usada no cenário BASE-003, excluir primeiro o relato associado.
- **Passos executados:** consulta à listagem, cadastro, edição e exclusão de uma empresa fictícia.
- **Resultado esperado:** a consulta, o cadastro, a edição e a exclusão são refletidos na listagem de Empresas.
- **Resultado obtido:** a listagem exibiu os registros existentes. O cadastro, a edição e a exclusão da empresa fictícia foram concluídos com sucesso, com as respectivas alterações refletidas na listagem.
- **Status:** Aprovado.
- **Evidências:**

![Listagem de empresas com registros de exemplo](./evidences/base/BASE-002-companies.png)

#### BASE-003 — Gerenciamento de Relatos

- **Objetivo:** verificar as operações existentes de Relatos.
- **Pré-condições:** ambiente local disponível e empresa fictícia cadastrada.
- **Procedimento previsto:** abrir Relatos, consultar a listagem, cadastrar um relato associado à empresa fictícia, editar o relato e excluí-lo antes da exclusão da empresa.
- **Passos executados:** consulta à listagem, cadastro, edição e exclusão de um relato fictício.
- **Resultado esperado:** a consulta, o cadastro, a edição e a exclusão são refletidos na listagem de Relatos.
- **Resultado obtido:** a listagem exibiu os relatos existentes. O cadastro, a edição e a exclusão do relato fictício foram concluídos com sucesso, com as respectivas alterações refletidas na listagem.
- **Status:** Aprovado.
- **Evidências:**

![Listagem de relatos com títulos e status](./evidences/base/BASE-003-records.png)

## Épico 1 — Pessoa

Os cenários abaixo registram a validação de cadastro, consulta, unicidade do CPF, campos obrigatórios e normalização do CPF.

### Verificações automatizadas da Fase 1

Verificações executadas no serviço `frontend` do ambiente Docker local.

| Verificação | Resultado esperado | Resultado obtido | Status |
| --- | --- | --- | --- |
| Tipos · `pnpm exec tsc --noEmit -p tsconfig.app.json` | Sem erros de tipos. | Nenhum diagnóstico reportado. | Aprovado |
| Lint · `pnpm run lint --fix` | Sem erros de lint. | Execução concluída sem diagnósticos reportados. | Aprovado |
| Vitest · `pnpm test` | Suíte existente e novos testes aprovados. | 26 testes aprovados em 4 arquivos: 17 de CPF, 2 dos serviços de Pessoas e 7 do helper compartilhado. | Aprovado |
| Build · `pnpm run build` | Compilação e geração do bundle concluídas. | Compilação concluída com sucesso, conforme validação no ambiente local. | Aprovado |

### PES-001 — Cadastro e consulta de pessoa

- **Objetivo:** validar cadastro e consulta, conforme o Épico Pessoa.
- **Pré-condições:** ambiente local disponível e CPF fictício ainda não cadastrado.
- **Procedimento previsto:** abrir Pessoas, cadastrar nome completo, CPF, e-mail e data de nascimento e consultar o registro na listagem.
- **Resultado esperado:** a pessoa é cadastrada e seus dados podem ser consultados.
- **Resultado obtido:** a listagem de Pessoas foi exibida com registros, e o formulário foi preenchido para cadastro. A nova pessoa retornou em "Pessoas".
- **Status:** Aprovado.
- **Evidências:**

![Listagem de pessoas](./evidences/people/PES-001-01-people.png)

![Formulário de cadastro de pessoa preenchido](./evidences/people/PES-001-02-add-people.png)

#### Comportamento do formulário em caso de falha e reabertura

- **Passos executados:** cancelar ou fechar o modal preenchido e abri-lo novamente. Verificar a preservação dos campos após falha com o modal aberto, a nova tentativa manual e o fechamento após cadastro válido.
- **Resultado esperado:** ao reabrir após fechar, cancelar ou concluir o cadastro, o formulário está vazio. Em caso de falha, os dados permanecem disponíveis enquanto o modal estiver aberto, sem reenvio automático. Após sucesso, a pessoa aparece na listagem.
- **Resultado obtido:** após cancelar ou fechar o modal preenchido, a reabertura apresentou os campos vazios. Na falha de requisição, o modal permaneceu aberto, os valores foram preservados e a ação **Cadastrar** ficou disponível para nova tentativa manual. Nenhuma gravação foi repetida automaticamente. Após um cadastro válido, o modal fechou, a pessoa apareceu na listagem e o formulário foi exibido vazio na abertura seguinte.
- **Status:** Aprovado.
- **Evidências:** captura do modal após falha de requisição simulada no modo **Offline**.

![Aviso de falha no cadastro de pessoa, com os campos preservados e o botão Cadastrar disponível](./evidences/people/PES-001-03-error-adding-person.png)

### PES-002 — Rejeição de CPF duplicado

- **Objetivo:** validar a unicidade do CPF no cadastro global.
- **Pré-condições:** pessoa fictícia já cadastrada.
- **Procedimento previsto:** tentar cadastrar outra pessoa com o mesmo CPF.
- **Resultado esperado:** o cadastro duplicado é rejeitado e a interface informa o conflito.
- **Resultado obtido:** a interface exibiu a mensagem "Este CPF já está cadastrado." no campo CPF.
- **Status:** Aprovado.
- **Evidências:**

![Validação de CPF duplicado no formulário](./evidences/people/PES-002-duplicate-cpf-error.png)

### PES-003 — Validação de campos obrigatórios

- **Objetivo:** impedir o cadastro sem nome completo, CPF, e-mail ou data de nascimento.
- **Procedimento previsto:** abrir o formulário e tentar cadastrar omitindo, em cada tentativa, um dos quatro campos obrigatórios.
- **Resultado esperado:** o campo ausente é indicado, os demais valores são preservados e nenhum cadastro é enviado.
- **Resultado obtido:** o formulário indicou o campo ausente para nome, CPF, e-mail e data de nascimento nas tentativas registradas.
- **Status:** Aprovado.
- **Evidências:**

![Campo nome obrigatório](./evidences/people/PES-003-01-error-name.png)

![Campo CPF obrigatório](./evidences/people/PES-003-02-error-cpf.png)

![Campo e-mail obrigatório](./evidences/people/PES-003-03-error-email.png)

![Campo data de nascimento obrigatório](./evidences/people/PES-003-04-error-birth-date.png)

### PES-004 — Normalização e validação do CPF

- **Objetivo:** verificar a máscara automática do campo de CPF, o limite de 11 dígitos e a normalização exigida pelo contrato da API, preservando zeros à esquerda.
- **Procedimento previsto:** digitar um CPF fictício começando por zero e observar a aplicação progressiva de pontos e hífen. Verificar que o 12º dígito não é aceito. Colar o CPF sem máscara e confirmar a formatação automática. Inserir letras e outros caracteres não numéricos e verificar que são descartados. Consultar o payload do POST e verificar que contém uma string com 11 dígitos.
- **Resultado esperado:** a máscara é aplicada durante a digitação e ao colar o CPF sem pontuação. O campo aceita somente dígitos, descarta caracteres não numéricos e limita a entrada a 11 dígitos. O POST envia apenas os 11 dígitos, preservando zeros à esquerda.
- **Resultado obtido:** na validação funcional, a colagem do CPF com letras descartou as letras e formatou os dígitos. O payload capturado do POST contém CPF como string `"00011001100"`, com 11 dígitos e zeros à esquerda preservados. Os testes unitários verificam a máscara para entradas parciais, a formatação de uma sequência de 11 dígitos sem pontuação e a manutenção do valor anterior quando a entrada excede o limite.
- **Status:** Aprovado.
- **Evidências:** captura do payload do POST.

![Payload do cadastro com CPF numérico de 11 dígitos e zeros à esquerda](./evidences/people/PES-004-01-add-people-payload.png)

## Épico 2 — Envolvimento

Validação manual registrada nos cenários abaixo.

### Verificações automatizadas da Fase 2

| Verificação | Resultado esperado | Resultado obtido | Status |
| --- | --- | --- | --- |
| Asserções isoladas no Node.js | Validar os dados de envolvimento e verificar comportamentos específicos com simulação. | 13 asserções de domínio aprovadas, incluindo IDs inválidos, vínculos de outro relato, papéis inválidos e respostas sem classificação. As verificações com simulação confirmaram os atributos de acessibilidade do botão do menu, a associação do erro `404` ao campo Pessoa e os avisos após a gravação. | Aprovado |
| Tipos · `docker compose exec frontend pnpm exec tsc --noEmit -p tsconfig.app.json` | Verificação concluída sem erros de tipo. | Nenhum diagnóstico reportado. | Aprovado |
| Vitest · `docker compose exec frontend pnpm test` | Suíte completa aprovada. | 39 testes aprovados em 6 arquivos, em 6,40 s, incluindo 11 de domínio e 2 de serviços da Fase 2. | Aprovado |
| Lint · `docker compose exec frontend pnpm run lint --fix` | Execução concluída sem erros de lint. | Nenhum diagnóstico reportado. | Aprovado |
| Build · `docker compose exec frontend pnpm run build` | Compilação TypeScript e geração do bundle concluídas. | Build concluído em 5 min 8 s, com 3.893 módulos transformados. O bundle JavaScript principal ficou com 1.301,07 kB minificado e 409,63 kB com gzip. O Vite emitiu aviso de chunk acima de 500 kB. | Aprovado com aviso |

### ENV-001 — Cadastro e consulta de envolvimentos

- **Objetivo:** validar o cadastro e a consulta do envolvimento de uma pessoa em relatos distintos.
- **Pré-condições:** dois relatos disponíveis e pessoa cadastrada sem vínculo com eles.
- **Passos executados:** vincular Fulano ao relato nº 2 como Relatante e ao relato nº 1 como Testemunha. Consultar a tabela de envolvidos de cada relato após a submissão.
- **Resultado esperado:** a mesma pessoa pode ser vinculada a relatos diferentes, e cada relato exibe o papel escolhido para aquele vínculo.
- **Resultado obtido:** Fulano foi exibido como Relatante no relato nº 2 e como Testemunha no relato nº 1, confirmando a reutilização da mesma pessoa com papéis distintos.
- **Status:** Aprovado.
- **Evidências:**

![Fulano listado como Relatante no relato nº 2](./evidences/involvements/ENV-001-01-fulano-selected-rapporteur.png)

![Fulano listado como Testemunha no relato nº 1](./evidences/involvements/ENV-001-02-fulano-selected-witness.png)

### ENV-002 — Prevenção de vínculos duplicados

- **Objetivo:** verificar a prevenção de duplicidade no fluxo convencional da interface e a rejeição do POST pela API quando a lista de envolvidos está desatualizada.
- **Pré-condições:** pessoa já vinculada ao relato para verificar o bloqueio no seletor. Para o teste da API, abrir o mesmo relato em duas abas com a lista carregada antes de gravar o vínculo.
- **Passos executados:** abrir o seletor de pessoas no relato que já contém Fulano e verificar a opção correspondente. Após um vínculo, verificar a disponibilidade do botão **Vincular pessoa** antes de preencher uma nova combinação válida.
- **Resultado esperado:** pessoas já vinculadas ficam desabilitadas no seletor, com indicação do papel atual. O botão permanece desabilitado até que exista uma nova seleção válida.
- **Resultado obtido:** Fulano ficou desabilitado no seletor e identificado como Testemunha. O botão de vinculação permaneceu desabilitado sem dados válidos para nova submissão. A interface impediu a tentativa de duplicidade pelo fluxo convencional.
- **Status:** Aprovado.
- **Evidências:**

![Opção de Fulano desabilitada no seletor, com indicação do papel atual](./evidences/involvements/ENV-002-01-fulano-disabled.png)

![Botão Vincular pessoa desabilitado com Pessoa 2 selecionada, já vinculada como Testemunha](./evidences/involvements/ENV-002-02-fulano-button%20disabled.png)

#### Conflito com a consulta desatualizada

- **Passos executados:** abrir o relato nº 5 em duas abas. Vincular a pessoa em uma aba e, sem atualizar a consulta na outra, tentar vincular novamente a mesma pessoa. Conferir o status do POST no painel de rede e o estado do formulário após a resposta. Acionar **Consultar novamente** e conferir o aviso e a lista atualizada.
- **Resultado esperado:** a API rejeita o segundo POST com HTTP `409 Conflict`. A interface preserva a pessoa e o papel selecionados, informa a duplicidade, desabilita **Vincular pessoa** e oferece **Consultar novamente**. A ação repete apenas a consulta e a tabela volta a exibir um único vínculo para a pessoa, com o papel já salvo.
- **Resultado obtido:** o POST para `/records/5/involvements` retornou HTTP `409 Conflict`. O aviso de duplicidade e a ação **Consultar novamente** foram exibidos. A seleção de **Pessoa 2** como **Testemunha** foi preservada e o botão **Vincular pessoa** ficou desabilitado. Após a reconsulta, a lista foi atualizada, o vínculo permaneceu único com o papel salvo e a interface exibiu **O vínculo anterior foi recusado por duplicidade.**
- **Status:** Aprovado. A prevenção de duplicidade foi validada pela interface e pela API, incluindo a atualização da lista após o conflito.
- **Evidências:**

![POST de vínculo rejeitado com HTTP 409, aviso de duplicidade, ação Consultar novamente e campos preservados](./evidences/involvements/ENV-002-03-error-409.png)

![Lista de envolvidos atualizada após a reconsulta, com o vínculo único e o aviso de que a tentativa anterior foi recusada por duplicidade](./evidences/involvements/ENV-002-04-conflict-refresh.png)

### ENV-003 — Classificação de anonimato

- **Objetivo:** validar a classificação de anonimato exibida conforme a resposta da API.
- **Pré-condições:** relato sem envolvidos e pessoas disponíveis para vinculação.
- **Passos executados:** consultar o selo do relato nº 5 com a lista vazia. Repetir a consulta após vincular pessoas com papéis diferentes de Relatante e após vincular o primeiro Relatante.
- **Resultado esperado:** o selo exibe **Anônimo** nos dois primeiros estados e **Identificado** após a inclusão do Relatante.
- **Resultado obtido:** o selo exibiu **Anônimo** com a lista vazia e permaneceu assim com apenas os papéis Vítima e Denunciado. Após a inclusão do primeiro Relatante, a tela exibiu **Identificado**.
- **Status:** Aprovado.
- **Evidências:**

![Relato nº 5 classificado como Anônimo com a lista de envolvidos vazia](./evidences/involvements/ENV-003-01-report-without-any-involvement.png)

![Relato nº 5 ainda classificado como Anônimo com envolvidos e sem Relatante](./evidences/involvements/ENV-003-02-report-without-rapporteur.png)

![Relato nº 5 classificado como Identificado após o primeiro vínculo de Relatante](./evidences/involvements/ENV-003-03-report-with-rapporteur.png)

### ENV-004 — Validações complementares

- **Objetivo:** verificar a indisponibilidade do relato, a validação do formulário, a recuperação da consulta e a usabilidade em largura reduzida.
- **Pré-condições:** ambiente local disponível e controle da falha de consulta após a gravação.
- **Passos executados:** acessar diretamente um identificador sem relato disponível. Conferir a habilitação do botão com campos incompletos e com os dois campos válidos. Concluir um POST de vínculo, interromper o GET subsequente de envolvidos e restabelecer a conexão antes de acionar **Consultar novamente**. Verificar a navegação rápida entre relatos, o uso em largura reduzida, a navegação por teclado e o acesso às ações de editar e excluir na listagem.
- **Resultado esperado:** relato indisponível apresenta aviso e ação de retorno. A interface impede o envio incompleto. Se o vínculo for salvo e a consulta falhar, a tela diferencia a gravação confirmada da atualização pendente e permite consultar novamente. A navegação entre relatos mantém os dados do relato atual, e os controles e tabelas permanecem utilizáveis em largura reduzida.
- **Resultado obtido:** o acesso ao relato nº 6 exibiu **Relato indisponível** e a ação de retorno. O botão de vínculo foi habilitado somente com os dois campos válidos. O vínculo foi salvo, mas a falha no GET gerou o aviso de atualização pendente. Após restabelecer a conexão e repetir a consulta, o GET retornou HTTP 200 e a tabela exibiu os envolvidos corretamente. Na navegação entre relatos, a tela manteve os dados do relato atual. A interface permaneceu operável em largura reduzida. A navegação por teclado e as ações da listagem permaneceram disponíveis.
- **Status:** Aprovado.
- **Evidências:**

![Aviso de relato indisponível e ação Voltar para relatos](./evidences/involvements/ENV-004-01-access-with-an-invalid-id.png)

![Vínculo salvo com aviso de falha na atualização dos envolvidos](./evidences/involvements/ENV-004-02-error-to-get-involvements.png)

![Consulta de envolvidos restabelecida, com resposta HTTP 200 e tabela atualizada](./evidences/involvements/ENV-004-03-error-to-get-involvements.png)

## Funcionalidades complementares

### Verificações automatizadas da Fase 3

| Verificação | Resultado esperado | Resultado obtido | Status |
| --- | --- | --- | --- |
| Tipos · `pnpm exec tsc --noEmit -p tsconfig.app.json` | Sem erros de tipos. | Nenhum diagnóstico reportado. | Aprovado |
| Lint · `pnpm run lint --fix` | Sem erros de lint. | Nenhum diagnóstico reportado. | Aprovado |
| Vitest · `pnpm test` | Suíte completa aprovada. | 55 testes aprovados em 8 arquivos, em 6,84 s, incluindo 14 de busca e máscara de CPF e 2 do serviço de edição de pessoas. | Aprovado |
| Build · `pnpm run build` | Compilação TypeScript e geração do bundle concluídas. | Build concluído com geração do bundle. | Aprovado |

### M1-001 — Busca local e estados vazios

- **Objetivo:** validar a busca local na página Pessoas e no seletor do relato.
- **Pré-condições:** ambiente local disponível e pessoas fictícias cadastradas, incluindo uma com CPF iniciado por zero. Para conferir o estado sem cadastros, usar uma base de teste vazia.
- **Passos executados:** na página Pessoas e no seletor do relato, buscar por parte do nome e digitar progressivamente o CPF, com e sem máscara, até completar os 11 dígitos. Repetir com dois cadastros que compartilham um prefixo. Testar um termo sem correspondência, limpar o filtro e consultar uma base vazia. Conferir a aba de rede após as consultas iniciais.
- **Resultado esperado:** a lista é filtrada a cada dígito e preserva o zero à esquerda. Cadastros com o mesmo prefixo permanecem visíveis até a digitação distingui-los. Com 11 dígitos a correspondência é exata. Nenhuma digitação dispara requisições. Limpar o filtro restaura a lista.
- **Resultado obtido:** as duas telas retornaram as correspondências por nome e filtraram por CPF a cada dígito, preservando o zero à esquerda. Os cadastros com prefixo comum permaneceram visíveis até a digitação distinguir os números. A consulta com os 11 dígitos retornou a pessoa correspondente. As telas distinguiram cadastro vazio de busca sem correspondência. A lista foi restaurada ao limpar o filtro e a digitação não gerou requisições.
- **Status:** Aprovado.
- **Evidências:**

![Busca por nome na página Pessoas](./evidences/phase-3/m1-search/M1-001-01-search-person-by-name.png)

![Busca por CPF na página Pessoas](./evidences/phase-3/m1-search/M1-001-02-search-person-by-doc.png)

### M1-002 — Homônimos, privacidade e navegação

- **Objetivo:** verificar a identificação de homônimos, a exibição parcial do CPF e a usabilidade do seletor.
- **Pré-condições:** três pessoas fictícias com o mesmo nome, duas com os mesmos quatro dígitos finais e outra com final distinto. Incluir uma pessoa de nome único e vincular uma das pessoas ao relato.
- **Passos executados:** abrir o seletor sem filtro, buscar pelo nome e pesquisar os 11 dígitos do CPF de cada homônimo com sufixo igual. Conferir a opção já vinculada e repetir a navegação por teclado e em janela estreita.
- **Resultado esperado:** todas as opções exibem o nome como informação principal e a máscara `***.***.*00-00` com os quatro últimos dígitos visíveis. A busca exata retorna a opção correspondente mesmo com sufixo igual. A pessoa vinculada permanece desabilitada com indicação do papel. Os controles permanecem operáveis por teclado e em largura reduzida.
- **Resultado obtido:** o seletor exibiu o nome e o CPF parcialmente mascarado nas opções, inclusive para pessoas de nome único. A busca pelos 11 dígitos retornou a pessoa correspondente entre homônimos com sufixo igual. A opção já vinculada permaneceu desabilitada e com o papel visível. O seletor permaneceu operável por teclado e em largura reduzida.
- **Status:** Aprovado.
- **Evidências:**

![Busca por nome no seletor do relato com CPF parcialmente mascarado](./evidences/phase-3/m1-search/M1-002-01-search-person-by-name.png)

![Busca por CPF no seletor do relato com documento parcialmente mascarado na opção](./evidences/phase-3/m1-search/M1-002-02-search-person-by-doc.png)

### M2-001 — Edição, persistência e busca

- **Objetivo:** validar o preenchimento inicial, a atualização do cadastro e a reaplicação do filtro.
- **Pré-condições:** pessoa fictícia com CPF iniciado por zero.
- **Passos executados:** aplicar um filtro na página Pessoas, abrir a edição do cadastro com o nome "pessoa" e conferir os quatro campos preenchidos. Alterar o nome para "Pessoa 1", manter o CPF original e confirmar. Conferir o PUT e a listagem com a busca ativa. Editar também o CPF, o e-mail e a data de nascimento e conferir a persistência após recarregar. Por teclado, cancelar uma edição e, em seguida, salvar uma alteração que retire a linha do filtro ativo.
- **Resultado esperado:** o modal apresenta os dados atuais. O PUT recebe os quatro campos, com CPF em string de 11 dígitos e data em `YYYY-MM-DD`. A interface confirma a edição, fecha o modal e reaplica a busca ativa. A edição com o CPF original é aceita e as alterações persistem após recarregar. O foco retorna ao botão **Editar** ao cancelar e ao campo de busca se a linha sair do filtro ativo.
- **Resultado obtido:** o modal apresentou os dados atuais. O PUT enviou os quatro campos no formato esperado e aceitou manter o CPF original com zero à esquerda. O filtro foi reaplicado após salvar e as alterações nos campos permaneceram após recarregar. O foco retornou ao botão **Editar** ao cancelar e ao campo de busca quando a linha saiu do filtro ativo.
- **Status:** Aprovado.
- **Evidências:**

![Cadastro exibido na listagem após a atualização do nome](./evidences/phase-3/m2-person-editing/M2-001-update-name-person.png)

### M2-002 — Validação, conflito e cancelamento

- **Objetivo:** verificar a validação dos campos, o tratamento do conflito e o descarte das alterações.
- **Pré-condições:** dois cadastros fictícios com CPFs distintos.
- **Passos executados:** verificar a indicação de campos obrigatórios e tentar salvar com o CPF de outro cadastro. Conferir a resposta de conflito e os valores no modal, corrigir o CPF e confirmar novamente. Verificar o descarte das alterações ao cancelar ou fechar e a proteção da submissão contra cliques repetidos.
- **Resultado esperado:** campos ausentes recebem indicação sem envio. O CPF de outra pessoa retorna HTTP `409` com mensagem no campo CPF, e o modal preserva os valores para correção e nova tentativa explícita. Cancelar ou fechar descarta a alteração e, ao reabrir, são exibidos os dados salvos. Cada submissão em andamento dispara um único PUT.
- **Resultado obtido:** os campos obrigatórios foram validados. O CPF de outro cadastro foi rejeitado com mensagem no campo CPF e os valores permaneceram disponíveis para correção. O cancelamento e o fechamento descartaram as alterações, e a proteção contra submissões repetidas funcionou conforme esperado.
- **Status:** Aprovado.
- **Evidências:**

![Mensagem de conflito de CPF no modal de edição](./evidences/phase-3/m2-person-editing/M2-002-error-to-update-cpf.png)

### M2-003 — Vínculos existentes e interface

- **Objetivo:** validar a atualização do cadastro no relato associado e a usabilidade da edição.
- **Pré-condições:** pessoa fictícia vinculada a um relato.
- **Passos executados:** conferir o nome, o papel e o selo do relato. Editar o nome na página Pessoas e consultar novamente o detalhe do relato. Conferir a ação de edição e o modal em janela estreita e por teclado.
- **Resultado esperado:** após a nova consulta, o relato exibe o nome atualizado com o mesmo vínculo, papel e selo. A opção da pessoa continua desabilitada com indicação do papel no seletor. A ação e o modal seguem o padrão de Empresas e permanecem utilizáveis em largura reduzida e por teclado.
- **Resultado obtido:** após nova consulta, o relato exibiu o nome atualizado e preservou o vínculo, o papel e o selo. A pessoa vinculada continuou desabilitada no seletor, com indicação do papel. A edição permaneceu utilizável por teclado e em largura reduzida.
- **Status:** Aprovado.

### M3-001 — Abertura, cancelamento e conflito no cadastro pelo relato

- **Objetivo:** verificar a reutilização do modal de cadastro e a preservação do formulário de vínculo.
- **Pré-condições:** relato disponível, pessoa fictícia selecionável e um CPF fictício já cadastrado.
- **Passos executados:** selecionar uma pessoa e o papel **Relatante**. Abrir **Cadastrar pessoa** pelo teclado, preencher o modal e cancelar. Repetir o procedimento com o botão de fechamento do modal. Reabrir, preencher com um CPF já cadastrado e acionar **Cadastrar** repetidamente enquanto o envio estiver em andamento. Conferir as requisições na aba de rede.
- **Resultado esperado:** cancelar ou fechar descarta os campos internos, preserva a seleção e o papel, restaura o foco à ação **Cadastrar pessoa** e não envia gravação. Cada submissão em andamento gera um único POST. O CPF duplicado retorna HTTP `409` com indicação no campo, e os valores do modal permanecem disponíveis para correção.
- **Resultado obtido:** o cancelamento e o fechamento restauraram o foco à ação **Cadastrar pessoa**, mantiveram a seleção e o papel e não geraram gravações. Ao reabrir, o modal apresentou os campos vazios. A tentativa de cadastro com CPF duplicado gerou um único POST, que retornou HTTP `409`. O modal permaneceu aberto com os campos preenchidos e exibiu **Este CPF já está cadastrado** no campo CPF.
- **Status:** Aprovado.
- **Evidências:**

![Conflito de CPF no modal de cadastro aberto pelo relato](./evidences/phase-3/m3-record-registration/M3-001-error-cpf.png)

### M3-002 — Cadastro, busca e confirmação do vínculo

- **Objetivo:** validar o cadastro direto após falha na consulta de pessoas, a seleção automática e a independência das gravações.
- **Pré-condições:** relato disponível sem Relatante e CPF fictício ainda não cadastrado.
- **Passos executados:** bloquear a URL de `/people` na aba de rede e abrir o relato. Após a falha do GET, remover o bloqueio sem recarregar a página. Selecionar **Relatante**, cadastrar uma pessoa e conferir o formulário antes de repetir a consulta por **Tentar novamente**. Buscar a pessoa recém-cadastrada por nome e pelo início do CPF. Conferir as requisições, a lista e o selo antes e depois de acionar **Vincular pessoa**.
- **Resultado esperado:** a falha do GET permite o cadastro e mantém o vínculo bloqueado até a reconsulta bem-sucedida. A pessoa criada permanece selecionada, com o papel preservado e uma única opção que apresenta a máscara parcial do CPF. O POST de vínculo ocorre somente após a confirmação. A consulta seguinte atualiza a lista e o selo para **Identificado** e desabilita a opção com a indicação do papel.
- **Resultado obtido:** o cadastro foi concluído após a falha da consulta. A pessoa ficou selecionada como **Relatante** e o vínculo permaneceu bloqueado até a reconsulta. Após o GET bem-sucedido, a pessoa continuou selecionada e foi localizada uma única vez por nome e pelo início do CPF, com o documento parcialmente mascarado. Antes da confirmação, a lista permaneceu sem o novo vínculo e o selo exibiu **Anônimo**. A confirmação gerou um único POST de vínculo, seguido da atualização da lista e do selo para **Identificado**. A opção ficou desabilitada com a indicação **Já vinculada como Relatante**.
- **Status:** Aprovado.
- **Evidências:**

![Pessoa recém-cadastrada selecionada como Testemunha antes da confirmação do vínculo](./evidences/phase-3/m3-record-registration/M3-002-add-person-in-report-screen.png)

A captura ilustra a seleção automática antes da confirmação, em um fluxo com o papel Testemunha e o botão de vínculo habilitado. A recuperação do GET de Pessoas e a preservação do papel Relatante constam no resultado escrito acima.

#### Falha no envio do vínculo

- **Passos executados:** simular uma falha no POST de vínculo e conferir o estado do formulário e as requisições. Em seguida, cadastrar outra pessoa pelo relato.
- **Resultado esperado:** após a falha, a pessoa e o papel permanecem selecionados e qualquer nova tentativa de vínculo exige confirmação explícita. Após o cadastro de outra pessoa, o alerta anterior desaparece.
- **Resultado obtido:** a pessoa e o papel permaneceram selecionados, sem reenvio automático. O cadastro de outra pessoa limpou o alerta da tentativa anterior.
- **Status:** Aprovado.

## C1 — Dashboard gerencial

A C1 substitui a proposta de indicadores por papel no detalhe do relato e precede a Fase 4. Os seis cenários funcionais foram executados e aprovados no ambiente local.

### DASH-001 — Exibição e consistência dos indicadores

- **Passos executados:** abrir o Dashboard com os dados fictícios disponíveis no ambiente de teste. Comparar os cartões com as listagens de Empresas, Relatos e Pessoas no mesmo momento.
- **Resultado esperado:** cada cartão corresponde à respectiva listagem. Relatos arquivados, quando presentes, integram a contagem. A mensagem de boas-vindas e o aviso sobre dados de exemplo continuam visíveis.
- **Resultado obtido:** Os cartões corresponderam às listagens de Empresas, Relatos e Pessoas. A mensagem de boas-vindas e o aviso sobre dados de exemplo permaneceram visíveis.
- **Status:** Aprovado.

![Dashboard com os indicadores e gráficos](./evidences/dashboard/DASH-001-dashboard.png)

### DASH-002 — Distribuição dos dados nos gráficos

- **Passos executados:** comparar a distribuição exibida com os status e as empresas dos relatos já cadastrados. Quando a base contiver um único status ou empresas sem relatos, conferir também a apresentação dessas condições.
- **Resultado esperado:** os rótulos, as quantidades e as proporções da rosca correspondem à distribuição dos relatos por status. As barras correspondem aos vínculos por empresa. Um único status presente ocupa toda a rosca, e empresas sem relatos aparecem com zero quando há relatos na base.
- **Resultado obtido:** Os valores e as proporções da rosca corresponderam aos status dos relatos, e as barras refletiram os vínculos por empresa. Os dois gráficos apresentaram rótulos e quantidades em texto.
- **Status:** Aprovado.

### DASH-003 — Carregamento, ausência de dados e falhas

- **Passos executados:** simular rede lenta ao abrir o Dashboard. Repetir com uma base sem cadastros e, separadamente, com empresas cadastradas e nenhum relato. Com a base de teste disponível, bloquear cada rota de listagem isoladamente na aba de rede. Remover o bloqueio e repetir a consulta pela ação exibida no indicador afetado.
- **Resultado esperado:** enquanto a resposta está pendente, a área afetada indica carregamento. Uma listagem bem-sucedida e vazia produz total zero. Os gráficos mostram mensagem de ausência quando aplicável. A falha torna o indicador e os gráficos dependentes indisponíveis, mantém os demais dados disponíveis e permite nova tentativa da rota afetada.
- **Resultado obtido:** A interface distinguiu carregamento, ausência de dados e falha. Na captura, Relatos ficou indisponível e apresentou a ação **Tentar novamente**. Os indicadores de Empresas e Pessoas continuaram visíveis, enquanto os gráficos dependentes exibiram avisos.
- **Status:** Aprovado.

![Falha parcial no carregamento dos relatos](./evidences/dashboard/DASH-003-01-dashboard-load-error.png)

A captura documenta o estado da interface. O histórico de rede visível não isola o GET de relatos nem sua repetição. REG-001 registra a conferência isolada.

### DASH-004 — Responsividade e legibilidade

- **Passos executados:** usar os cadastros fictícios disponíveis, incluindo nomes longos ou homônimos quando presentes. Validar a paginação se os cadastros excederem a capacidade de uma página. Conferir o Dashboard em janela larga e estreita, inclusive com o menu recolhido. Percorrer os controles por teclado, abrir outra página de barras, se disponível, e verificar os nomes, as quantidades e a ordem de leitura dos rótulos e listas na árvore de acessibilidade do navegador.
- **Resultado esperado:** os gráficos se reorganizam conforme o espaço disponível. Nomes e quantidades são legíveis em texto e os cadastros homônimos ficam distinguíveis. A paginação permite consultar todas as empresas pelo teclado, mantendo a mesma escala entre páginas.
- **Resultado obtido:** Em largura reduzida, os cartões e gráficos foram empilhados. Os nomes, os status e as quantidades permaneceram legíveis.
- **Status:** Aprovado.

![Dashboard em largura de 393 px](./evidences/dashboard/DASH-004-dashboard-small.png)

### DASH-005 — Atualização após retornar ao Dashboard

- **Passos executados:** registrar o estado inicial do Dashboard na base de teste. Cadastrar uma empresa e uma pessoa, criar um relato para a nova empresa e alterar a empresa e o status de outro relato. Retornar ao Dashboard após cada operação e comparar os cartões e gráficos com as listagens correspondentes.
- **Resultado esperado:** o Dashboard consulta novamente os dados ao retornar. Após as inclusões, os cartões correspondem às listagens atualizadas. A edição muda as distribuições conforme os campos gravados e preserva o total de relatos.
- **Resultado obtido:** Ao retornar ao Dashboard, os indicadores e os gráficos refletiram as alterações na base. Em relação à captura de [DASH-001](#dash-001--exibição-e-consistência-dos-indicadores), os totais de Relatos e Pessoas aumentaram, e o total de Empresas permaneceu igual. A rosca passou a exibir relatos arquivados e as barras refletiram o aumento de relatos em Rigel Serviços Ltda.
- **Status:** Aprovado.

![Dashboard com aumento nos totais de Relatos e Pessoas e três empresas](./evidences/dashboard/DASH-005-updated-dashboard.png)

A comparação com DASH-001 documenta a atualização de Relatos e Pessoas. A variação do total de Empresas está registrada em [REG-002](#reg-002--empresas).

### DASH-006 — Consultas de listagem e ausência de N+1

- **Passos executados:** abrir a aba de rede, limpar o histórico antes de navegar de outra página para o Dashboard e filtrar os GETs da API. Navegar pelas páginas do gráfico quando houver paginação e simular uma falha com nova tentativa. Distinguir eventuais requisições `OPTIONS` de preflight dos GETs.
- **Resultado esperado:** na configuração atual é enviado um GET para cada uma das três listagens por entrada no Dashboard. A paginação não envia requisições. A nova tentativa gera somente o GET correspondente. Não há consultas de detalhe nem de envolvimentos.
- **Resultado obtido:** O painel de rede registrou um GET bem-sucedido por listagem, com HTTP 200 em Empresas, Relatos e Pessoas. As duas entradas adicionais na captura eram requisições de preflight. A paginação não gerou consultas, e a nova tentativa repetiu apenas a consulta afetada. O Dashboard não consultou detalhes nem envolvimentos.
- **Status:** Aprovado.

![Consultas de listagem e preflights na aba Rede](./evidences/dashboard/DASH-006-dashboard-with-network.png)
- **Configuração de desenvolvimento:** o ponto de entrada atual renderiza `App` sem `StrictMode`. Em uma configuração futura que o habilite na raiz, o React pode repetir o ciclo inicial de efeitos em desenvolvimento e gerar dois GETs por listagem. Se observado, comparar com o build de produção e registrar o ambiente e a ação que originou as chamadas.

## Testes de regressão

A regressão integrada foi executada no ambiente local com dados fictícios. Os quatro cenários foram aprovados.

### REG-001 — Dashboard

- **Objetivo:** verificar a linha de base e a integração da visão gerencial com os demais fluxos, com base em BASE-001 e DASH-001 a DASH-006.
- **Pré-condições:** ambiente local ativo. Para paginação, utilizar mais de oito empresas e pelo menos um relato.
- **Passos executados:** abrir o Dashboard pelo menu, registrar os totais das listagens no mesmo estado da base e comparar as distribuições por status e empresa, incluindo relatos arquivados. Conferir a abertura com rede lenta e sair enquanto as respostas estão pendentes. Voltar ao Dashboard e conferir as consultas da entrada atual. Isolar uma falha de GET de Relatos na aba Rede, retirar o bloqueio e acionar **Tentar novamente** por teclado. Em largura reduzida, verificar foco, texto dos gráficos, ausência de rolagem horizontal da página e paginação por teclado com escala constante. Conferir os totais e gráficos ao retornar após as operações de REG-002 a REG-004.
- **Resultado esperado:** a mensagem de boas-vindas, o aviso e a navegação permanecem disponíveis. Os totais e gráficos correspondem às listagens. Cada entrada faz três GETs independentes, sem consultas de detalhe. Respostas da visita anterior não alteram a visita atual. A nova tentativa repete apenas o GET afetado. A paginação opera localmente, com rótulos e quantidades legíveis.
- **Resultado obtido:** Os totais e os gráficos corresponderam às listagens e foram atualizados ao retornar ao Dashboard. A entrada realizou as três consultas de listagem. O bloqueio de `GET /records` afetou o cartão de Relatos e os dois gráficos. A nova tentativa repetiu apenas essa consulta, que retornou HTTP 200. A paginação exibiu a nona empresa na segunda página sem novas consultas. A navegação e a leitura dos gráficos permaneceram disponíveis em largura reduzida e por teclado.
- **Status:** Aprovado.
- **Evidências:**

![Consulta de relatos bloqueada e demais indicadores disponíveis](./evidences/regression/REG-001-01-record-with-error-dashboard.png)

![Consulta de relatos recuperada após nova tentativa](./evidences/regression/REG-001-02-record-without-error-dashboard.png)

![Dashboard antes da edição, com nove empresas e o gráfico na segunda página](./evidences/regression/REG-001-03-dashboard-pagination.png)

### REG-002 — Empresas

- **Objetivo:** verificar o fluxo de BASE-002 e seu reflexo no Dashboard.
- **Pré-condições:** CNPJ fictício disponível.
- **Passos executados:** consultar Empresas, cadastrar e editar uma empresa fictícia. Conferir a listagem após cada operação e voltar ao Dashboard. Reutilizar a empresa em REG-003 e excluí-la ao término, após excluir os relatos associados. Conferir novamente a listagem e o Dashboard. Em largura reduzida, acessar as ações pela rolagem interna da tabela.
- **Resultado esperado:** criação e exclusão variam o total de empresas em uma unidade. A edição mantém o total e atualiza o rótulo no gráfico quando houver relatos na base. As ações da tabela permanecem acessíveis.
- **Resultado obtido:** A listagem refletiu cadastro, edição e exclusão. No recorte das capturas, o total de empresas passou de 9 para 8 após a exclusão, e as oito empresas restantes foram exibidas em uma página. As ações permaneceram acessíveis com a rolagem interna da tabela.
- **Status:** Aprovado.
- **Evidências:**

A captura anterior é compartilhada com [REG-001](#reg-001--dashboard).

![Dashboard após a exclusão de uma empresa e a edição do status de um relato](./evidences/regression/REG-002-003-dashboard-updated.png)

#### Revalidação do formato do CNPJ

- **Passos executados:** nos formulários de cadastro e edição de Empresas, tentar salvar com um CNPJ fictício de 14 caracteres contendo uma letra. Corrigir o campo para um CNPJ fictício de 14 dígitos e repetir a gravação.
- **Resultado esperado:** em ambos os formulários, a validação indica o erro no campo e bloqueia a submissão inválida. Após a correção, a gravação é concluída.
- **Resultado obtido:** o cadastro e a edição bloquearam a entrada com letra e permitiram salvar com o CNPJ corrigido.
- **Status:** Aprovado.

![Mensagem de validação numérica do CNPJ no formulário de cadastro de empresa](./evidences/regression/REG-002-cnpj-validation.png)

### REG-003 — Relatos

- **Objetivo:** verificar as operações de BASE-003, o acesso ao detalhe e o reflexo das gravações na C1.
- **Pré-condições:** empresa de REG-002 e outra empresa disponível.
- **Passos executados:** consultar Relatos e verificar na aba Rede que a listagem não carrega envolvidos por linha. Criar dois relatos fictícios, abrir o detalhe, voltar à listagem e alterar o status e a empresa de um deles. Conferir as mudanças no Dashboard e preservar os relatos para REG-004. Após REG-004, excluir ambos e conferir a listagem e o Dashboard. Verificar as ações de detalhe, edição e exclusão por teclado e com rolagem interna em largura reduzida.
- **Resultado esperado:** listagens, total e distribuições acompanham as inclusões e exclusões. A edição altera as distribuições e mantém o total de relatos. Ações e navegação permanecem disponíveis.
- **Resultado obtido:** A listagem, o cadastro, a edição, a exclusão, o acesso ao detalhe e o retorno funcionaram conforme esperado. A listagem não consultou envolvidos por linha. Nas capturas da comparação, o total permaneceu em 5 relatos após a edição de status. A contagem de **Aguardando investigação** passou de 1 para 0 e a de **Arquivado** passou de 1 para 2.
- **Status:** Aprovado.
- **Evidências:**

A [comparação visual de REG-001 e REG-002](#reg-002--empresas) documenta a mudança de status e a preservação do total de relatos.

### REG-004 — Pessoas e envolvimentos

- **Objetivo:** verificar a integração das cinco histórias do PRD com M1, M2, M3 e o Dashboard.
- **Pré-condições:** dois relatos fictícios, com pelo menos um sem Relatante. Dispor de cadastro fictício representativo para observar a busca local e registrar o tamanho da coleção.
- **Passos executados:** cadastrar uma pessoa na página Pessoas com CPF iniciado por zero. Conferir os quatro campos obrigatórios e localizar o cadastro por nome e por CPF com e sem máscara. Verificar a rejeição do CPF duplicado e, se houver homônimos, a distinção por CPF no seletor. Vincular a pessoa como Testemunha em um relato e Relatante no outro. Conferir os quatro papéis, a opção já vinculada desabilitada e a classificação em ambos. Editar o nome em Pessoas, conferir foco ao fechar o modal e voltar aos dois relatos para confirmar a preservação dos papéis. Pelo relato sem Relatante, cadastrar outra pessoa com o papel Relatante selecionado. Conferir a lista e o selo antes e depois da confirmação explícita. Comparar totais do Dashboard após cada cadastro e após edição e vínculo. Observar a aba Rede e o console durante o fluxo, sem exportar payloads. Em uma sessão de teste, atrasar o GET de envolvidos do primeiro relato, trocar para o segundo pela navegação interna e liberar a resposta antiga somente após o segundo GET concluir. Conferir a ordem na aba Rede.
- **Resultado esperado:** a busca responde localmente sem requisições por termo. O CPF mantém 11 dígitos e zeros à esquerda e aparece parcialmente mascarado no seletor. A mesma pessoa mantém o papel de cada relato após edição. O cadastro pelo relato produz apenas o POST de pessoa. O POST de vínculo exige confirmação e a consulta subsequente atualiza a lista e o selo. Envios repetidos durante a gravação geram uma única requisição por operação. Cada cadastro soma uma pessoa ao Dashboard. Edição e vínculo preservam os totais e os gráficos. A resposta antiga não altera a tela do segundo relato. O console não exibe dados pessoais nem payloads.
- **Resultado obtido:** O cadastro preservou o zero inicial do CPF e rejeitou duplicatas. A busca por nome e CPF foi local. A mesma pessoa foi vinculada aos dois relatos com papéis distintos, o vínculo duplicado foi impedido e a edição preservou os vínculos. O cadastro pelo relato manteve o vínculo separado da criação da pessoa. Após a confirmação explícita, a lista foi atualizada e o selo passou de **Anônimo** para **Identificado**. Os cadastros aumentaram o total de pessoas. Edição e vínculo preservaram os totais. A resposta atrasada do primeiro relato não alterou o segundo. O console não exibiu dados pessoais ou payloads.
- **Status:** Aprovado.

## Verificações finais de qualidade

### Inspeção do repositório

- A comparação da árvore de trabalho com a base original `85afa50` não apresentou diferenças em `server/`, `client/package.json` ou `client/pnpm-lock.yaml`. O diff da C1 contém apenas a página, os estilos, as funções de agregação e seus testes no código do frontend.
- A suíte passou de 55 testes em 8 arquivos na Fase 3 para 67 testes em 9 arquivos na execução final, incluindo 12 casos da C1.
- O Dashboard usa três efeitos de consulta independentes e ignora resultados após a limpeza do efeito. O ponto de entrada atual monta a aplicação sem `StrictMode`. As coleções integrais são uma característica dos endpoints existentes. O indicador de Pessoas mantém apenas a contagem em estado. Os gráficos usam status, identificadores e nomes de empresas.
- A agregação e a ordenação do Dashboard são recalculadas quando outra consulta atualiza a página, mesmo com as mesmas coleções de empresas e relatos. O custo adicional ocorre no navegador e não gera requisições. A relevância depende do volume das coleções.
- As 42 imagens referenciadas existem. As cinco capturas do Dashboard representam a estrutura, a legibilidade, o estado parcial e a atualização exibidos pela solução. DASH-005 mostra acréscimos em Relatos e Pessoas, com o total de Empresas igual ao de DASH-001. A redução do total de Empresas após a exclusão foi registrada em REG-002.

### Execução final

Verificações executadas na raiz do repositório com o serviço `frontend` ativo após a correção da validação de CNPJ.

| Verificação | Comando | Resultado esperado | Resultado obtido | Status |
| --- | --- | --- | --- | --- |
| Tipos | `docker compose exec frontend pnpm exec tsc --noEmit -p tsconfig.app.json` | Sem erros de tipos. | Nenhum diagnóstico foi exibido. | Aprovado |
| Lint | `docker compose exec frontend pnpm run lint` | Sem erros, com lint executado sem correção automática. | `eslint .` concluiu sem diagnósticos. | Aprovado |
| Testes | `docker compose exec frontend pnpm test` | Suíte aprovada, com 67 casos esperados em 9 arquivos. | 67 testes em 9 arquivos passaram em 6,63 s. | Aprovado |
| Build | `docker compose exec frontend pnpm run build` | TypeScript e bundle Vite concluídos. | 3.899 módulos transformados. O build concluiu em 5 min 14 s. O JavaScript principal ficou com 1.317,43 kB minificado e 414,58 kB com gzip. O Vite emitiu aviso de tamanho de chunk. | Aprovado com aviso |
