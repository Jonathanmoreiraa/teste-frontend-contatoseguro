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

Verificações da versão revisada executadas no serviço `frontend` do ambiente Docker local.

| Verificação | Resultado esperado | Resultado obtido | Status |
| --- | --- | --- | --- |
| Tipos · `pnpm exec tsc --noEmit -p tsconfig.app.json` | Sem erros de tipos. | Nenhum diagnóstico reportado. | Aprovado |
| Lint · `pnpm run lint --fix` | Sem erros de lint. | Execução concluída sem diagnósticos reportados. | Aprovado |
| Vitest · `pnpm test` | Suíte existente e novos testes aprovados. | 26 testes aprovados em 4 arquivos: 17 de CPF, 2 dos serviços de Pessoas e 7 do helper compartilhado. | Aprovado |
| Build · `pnpm run build` | Compilação e geração do bundle concluídas. | Compilação concluída com sucesso, conforme validação no ambiente local. | Aprovado |

Na execução anterior da Fase 1, o Vite concluiu o build com aviso de tamanho de chunk. O bundle principal tinha 1.228,41 kB minificado e 389,58 kB com gzip. Não há registro das métricas ou dos avisos da execução mais recente.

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

#### Revalidação do modal de cadastro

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

Validação pendente. A cobertura prevista inclui criação e consulta de vínculos, rejeição de duplicatas no mesmo relato e indicação de anonimato com base na resposta da API.

### ENV-001 — Criação e consulta de vínculo

- **Objetivo:** validar o registro e a consulta do papel de uma pessoa no relato.
- **Pré-condições:** relato fictício e pessoa cadastrada sem vínculo com esse relato.
- **Procedimento previsto:** abrir o detalhe do relato, selecionar a pessoa e um papel, confirmar o vínculo e consultar a lista de envolvidos.
- **Resultado esperado:** a pessoa e o papel selecionado são exibidos na lista.
- **Resultado obtido:** —
- **Status:** Pendente.
- **Evidências:** Pendente.

### ENV-002 — Prevenção de vínculo duplicado

- **Objetivo:** validar a regra de um vínculo por pessoa no mesmo relato.
- **Pré-condições:** pessoa já vinculada ao relato fictício.
- **Procedimento previsto:** verificar a opção desabilitada e seu papel atual. Para verificar o conflito da API, abrir o detalhe em duas sessões antes de vincular outra pessoa fictícia. Confirmar o vínculo na primeira sessão e tentar confirmá-lo na segunda, com a lista desatualizada.
- **Resultado esperado:** a interface impede a seleção quando o vínculo já é conhecido. A API rejeita a duplicata na sessão desatualizada e a interface informa o conflito.
- **Resultado obtido:** —
- **Status:** Pendente.
- **Evidências:** Pendente.

### ENV-003 — Indicação de anonimato

- **Objetivo:** validar a classificação de anonimato conforme a resposta da API.
- **Pré-condições:** relato fictício sem envolvidos e pessoas disponíveis para vinculação.
- **Procedimento previsto:** consultar o selo com a lista vazia, repetir a consulta após incluir uma pessoa com papel diferente de Relatante e verificar o selo após incluir o primeiro Relatante.
- **Resultado esperado:** o selo exibe **Anônimo** nos dois primeiros estados e **Identificado** após a inclusão do Relatante.
- **Resultado obtido:** —
- **Status:** Pendente.
- **Evidências:** Pendente.

## Funcionalidades complementares

Validação pendente. Registrar os cenários das melhorias efetivamente entregues com identificadores a partir de `COMP-001`.

## Testes de regressão

Validação pendente. Registrar cenários com identificadores a partir de `REG-001`. Repetir os cenários BASE-001 a BASE-003 após a implementação e comparar os resultados, referenciando os procedimentos da linha de base.

## Verificações finais de qualidade

Validação pendente. Registrar os resultados finais de tipos, lint, testes automatizados, build e integração com a API com identificadores a partir de `QUAL-001`. Manter as verificações automatizadas em tabela.
