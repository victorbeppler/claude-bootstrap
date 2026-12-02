# claude-bootstrap

Configura o **Claude Code** de ponta a ponta em qualquer codebase com um comando: `/bootstrap`.

O Claude analisa o projeto com subagentes em paralelo e gera **CLAUDE.md, AGENTS.md, memory-bank,
até 11 subagentes especializados e 6 slash commands**, tudo com conteúdo real do projeto (nomes,
comandos, padrões e caminhos de verdade, sem placeholder). Junto vêm três skills de revisão
(**auditoria técnica completa**, **pentest por contrato** e **auditoria de segurança do código**)
e o **humanizador**, que tira a cara de IA de textos em português. Quatro skills de design de
interface de terceiros entram como [extras opcionais](#extras-de-terceiros-opcionais).

---

## O que vem no pacote

| Skill | Comando | O que faz |
|---|---|---|
| **bootstrap** | `/bootstrap` | Analisa o repo e gera toda a estrutura de trabalho do Claude Code |
| **auditoria** | `/auditoria` | Auditoria técnica em 5 eixos (design/smell, auth, bancos, dependências, segurança) com subagentes read-only em paralelo |
| **pentest** | `/pentest` | Revisão de segurança no método de um pentest externo: inventário de rotas, 8 perguntas por rota e cards prontos para o issue tracker |
| **auditoria-seguranca** | `/auditoria-seguranca` | Caça a vulnerabilidades no código: ledger de cobertura, caçadores isolados, verificador independente, `findings.json` validado por schema (adaptada da [security-audit-skill da Cloudflare](https://github.com/cloudflare/security-audit-skill)) |
| **humanizador** | `/humanizador` | Tira a cara de IA de textos em português (README, PR, relatório, post): 27 padrões, do "não é só X, é Y" aos decalques do inglês, sem mudar o que o texto diz (adaptado do [Humanizer](https://github.com/blader/humanizer)) |

## Como funciona o `/bootstrap`

```mermaid
flowchart TD
    subgraph F0["Fase 0 · Pré-voo"]
        M["Modelo + esforço<br/>(/model opus · /effort max)"]
        V["Variáveis<br/>(ecossistema? skills da org?)"]
    end
    subgraph F1["Fase 1 · Análise paralela"]
        S1["Stack &<br/>Dependências"]
        S2["Arquitetura &<br/>Padrões"]
        S3["Segurança &<br/>Config"]
        S4["Domínio &<br/>Negócio"]
        S5["Testes &<br/>Qualidade"]
        S6["Ecossistema local<br/>(opcional)"]
    end
    subgraph F2["Fase 2 · Geração"]
        G1["CLAUDE.md · AGENTS.md"]
        G2[".mcp.json · settings"]
        G3["memory-bank/ (6)"]
        G4[".claude/agents/ (até 11)"]
        G5[".claude/commands/ (6)"]
    end
    F3["Fase 3 · Validação<br/>placeholders · G1 · G2 · G3"]
    F0 --> F1 --> F2 --> F3
```

### O que é gerado no seu projeto

```
seu-projeto/
├── CLAUDE.md                 # cérebro do Claude Code (≤ 180 linhas)
├── AGENTS.md                 # referência universal (Claude, Copilot, Cursor, Windsurf)
├── .mcp.json                 # MCPs conforme a stack
├── memory-bank/
│   ├── projectBrief.md       # objetivo e escopo
│   ├── productContext.md     # negócio e fluxos
│   ├── systemPatterns.md     # arquitetura (≥ 2 diagramas Mermaid)
│   ├── techContext.md        # stack, env, setup, deploy
│   ├── activeContext.md      # foco atual (atualizado a cada sessão)
│   └── progress.md           # andamento, débitos, riscos
└── .claude/
    ├── settings.json         # permissões base + deny list + hooks (commitável)
    ├── settings.local.json   # permissões pessoais (fora do git)
    ├── agents/               # architect, backend, frontend, bug-fix, new-features,
    │                         # tester, security, reviewer, pr-writer, docs, devops
    └── commands/             # /update-memory, /security-scan, /new-feature,
                              # /bug-fix, /create-pr, /explain-codebase
```

### Os subagentes e como eles se delegam

```mermaid
flowchart LR
    U([Você]) --> A[architect]
    U --> NF[new-features]
    U --> BF[bug-fix]
    A --> BE[backend]
    A --> FE[frontend]
    NF --> BE
    NF --> FE
    BE --> T[tester]
    FE --> T
    BF --> T
    T --> S[security]
    S --> D[docs]
```

| Agente | Papel | Escreve código? |
|---|---|---|
| `architect` | Planeja e orquestra tarefas end-to-end | Não, só delega |
| `backend` / `frontend` | Implementação na stack real | Sim |
| `bug-fix` | Reproduzir → causa raiz → correção mínima → teste de regressão | Sim |
| `new-features` | Plano aprovado → implementação delegada | Sim |
| `tester` | Testes unitários e de integração | Só testes |
| `security` | OWASP Top 10 Web + agentic/LLM, segredos, CVEs | Não |
| `reviewer` | Code review com `arquivo:linha` | Não |
| `pr-writer` | Título e corpo de PR a partir dos commits | Não |
| `docs` | Mantém o memory bank vivo | Só `.md` |
| `devops` | Docker, CI/CD, deploy | Sim |

## Diretrizes que o setup impõe

| | Diretriz | Por quê |
|---|---|---|
| **G1** | Commits e PRs **sem** trailer `Co-Authored-By` | O histórico Git fica atribuído ao autor humano |
| **G2** | Todos os agentes com o mesmo modelo (`model: opus`, alias) | Mesmo nível de raciocínio em toda a cadeia de delegação |
| **G3** | Mermaid + tabelas em vez de prosa | Diagrama envelhece melhor que texto, e a revisão humana leva segundos |

Todas são verificadas automaticamente na Fase 3. Para mudar alguma, edite
[`skills/bootstrap/referencias/diretrizes.md`](skills/bootstrap/referencias/diretrizes.md) antes de rodar.

---

## Instalação

Requer [Claude Code](https://docs.claude.com/en/docs/claude-code) e Node.js 18+.

### Opção A: instalador (recomendado)

```bash
# Em todos os projetos (~/.claude/skills)
npx github:victorbeppler/claude-bootstrap --global

# Ou só num projeto (<projeto>/.claude/skills)
npx github:victorbeppler/claude-bootstrap /caminho/do/projeto
```

| Opção | Efeito |
|---|---|
| `-g, --global` | Instala em `~/.claude/skills/` |
| `-o, --only <lista>` | Só algumas skills: `--only bootstrap,pentest` |
| `-f, --force` | Sobrescreve skills já instaladas |
| `-e, --extras <lista>` | Também instala plugins de terceiros ([extras](#extras-de-terceiros-opcionais)): `--extras impeccable,hallmark` ou `--extras all` |
| `--no-skills` | Só instala os extras, sem copiar as skills |
| `-l, --list` | Lista as skills e os extras disponíveis |

### Opção B: copiar manualmente

```bash
git clone https://github.com/victorbeppler/claude-bootstrap.git
cp -R claude-bootstrap/skills/* ~/.claude/skills/
```

### Opção C: prompt único (copiar e colar)

Não quer instalar nada? Use o [`prompt/setup-claude.md`](prompt/setup-claude.md): é o
`/bootstrap` inteiro num só arquivo. Abra o Claude Code na raiz do projeto, ajuste as variáveis
do topo e cole o arquivo.

> Esse arquivo é **gerado** a partir de `skills/bootstrap/` (`npm run build:prompt`), então as
> duas versões nunca divergem.

## Uso

```bash
cd /caminho/do/projeto
claude
```

Dentro da sessão:

```
/model opus
/effort max
/bootstrap
```

Se o projeto faz parte de um ecossistema com repositórios irmãos (microserviços, libs
compartilhadas), informe a pasta-mãe para os agentes poderem consultar os outros projetos:

```
/bootstrap --org-path ~/projetos/minha-org
```

Para um projeto isolado: `/bootstrap --standalone`.

Depois do setup:

| Comando | Para quê |
|---|---|
| `/agents` | Confirmar que os subagentes foram carregados |
| `/explain-codebase` | Ver o projeto explicado com base no que foi gerado |
| `/security-scan` | Primeiro scan de segurança |
| `/update-memory` | Salvar o contexto da sessão no memory bank |

> **Custo:** o `/bootstrap` é uma sessão longa e com bastante raciocínio. Ele roda **uma vez por
> projeto**, e os agentes gerados é que são usados no dia a dia.

## Auditoria, pentest e auditoria de segurança

As três skills são **read-only**: leem o código, provam cada achado com `arquivo:linha` e
**descrevem** os testes ativos (brute force, IDOR, etc.) como passos para você rodar no seu
ambiente descartável. Nenhum agente dispara ataque.

```mermaid
flowchart TB
    AU["/auditoria"] --> D["Design / Smell<br/>D-xx"]
    AU --> A["Brute force / Auth<br/>A-xx"]
    AU --> B["Bancos<br/>B-xx"]
    AU --> P["Dependências<br/>P-xx"]
    AU --> PT["/pentest<br/>S-xx"]
    AU -.->|opcional| AS["/auditoria-seguranca<br/>V-xx"]
    D & A & B & P & PT & AS --> C["Consolidado<br/>severidade · correlação · cobertura declarada"]
```

O princípio das três: **inventário antes de opinião**. Toda rodada fecha com cobertura declarada
(total / revisado / não coberto), porque revisão feita por tema parece completa e deixa passar
mais da metade.

> Use só em sistemas seus ou com autorização por escrito do dono.

### `/auditoria-seguranca` em detalhe

Enquanto o `/pentest` bate no **contrato da API**, a `/auditoria-seguranca` desce no **código** e
procura qualquer fronteira de confiança que ele deixe atravessar, em 11 famílias de classes de
ataque (web/auth, client-side, IA/LLM, supply chain, cloud, RPC/mensageria, exaustão de recursos,
isolamento de dados, mobile/desktop, código nativo e a base geral).

```mermaid
flowchart LR
    R["1 · Reconhecimento<br/>arquitetura + ledger"] --> H["2 · Caça<br/>caçadores isolados<br/>+ críticos de cobertura"]
    H --> V["3 · Verificador novo<br/>tenta derrubar"]
    V --> J["4 · findings.json<br/>validado por schema"]
    J --> I["5 · Verificação<br/>independente"]
    I --> RP["6 · RELATORIO.md<br/>+ PRECISA-VALIDACAO.md"]
```

| Conceito | O que garante |
|---|---|
| **Modo orientação** (padrão) | Pergunta pontual de segurança sem criar arquivo nem rodar as 6 fases |
| **Ledger de cobertura** | Cobertura declarada unidade a unidade, conferida por `scripts/validate-coverage-ledger.cjs` |
| **Quem acha não valida** | Todo candidato passa por um verificador novo, sem o contexto do caçador |
| **`confirmed` / `needs_validation` / `rejected`** | Só o confirmado tem severidade; o que depende de fato fora do código vira "precisa de validação" com o passo para você rodar |
| **Perfis `quick` · `standard` · `deep`** | Mudam amplitude e redundância, nunca a régua de evidência |
| **Rodadas aditivas** | A próxima rodada lê o ledger anterior e mira nas lacunas |

Saída padrão fora do repositório: `~/auditoria-seguranca/<repo>/run-<N>/`. Os validadores são
zero-dependência (`node --test skills/auditoria-seguranca/scripts/*.test.cjs`).

## Extras de terceiros (opcionais)

Quatro skills de design de interface que não são nossas. Elas **não são copiadas** para este
repositório: o instalador usa o sistema de plugins do próprio Claude Code (`claude plugin
marketplace add` + `claude plugin install`), então cada uma recebe as atualizações do autor.
Nenhuma é instalada por padrão.

| Extra | Repositório | Para quê | Requer | Hooks |
|---|---|---|---|---|
| `impeccable` | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | Revisar e polir interface que já existe: comandos `audit`, `critique`, `polish` e mais 21 | Nada; baixa o próprio binário em `~/.impeccable/bin` na primeira edição de UI | ⚠ No início da sessão, a cada Edit/Write e no fim de cada turno |
| `hallmark` | [Nutlope/hallmark](https://github.com/Nutlope/hallmark) | Página nova (landing, site) sem cara de IA; só mexe em design existente se você chamar o Hallmark pelo nome | Node 18+; Chrome e `puppeteer-core` para checar no navegador | Não |
| `taste` | [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) | Site institucional completo, conferido num Chrome headless em várias larguras de tela | Node 22+ e Chrome, Edge ou Chromium | Não |
| `ui-ux-pro-max` | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | Consulta a um banco local de estilos, paletas, fontes e guias por stack (instala 7 skills) | Python 3 | Não |

```bash
# Em todos os projetos (escopo de usuário)
npx github:victorbeppler/claude-bootstrap --global --extras impeccable,hallmark

# Num projeto: fica declarado em .claude/settings.json e o time recebe o convite ao abrir o projeto
npx github:victorbeppler/claude-bootstrap /caminho/do/projeto --extras impeccable

# Só os extras, sem copiar as skills
npx github:victorbeppler/claude-bootstrap --global --no-skills --extras all
```

Sem o `claude` no PATH, o instalador imprime os comandos para você rodar à mão.

Os agentes que o `/bootstrap` gera usam os extras que encontrarem instalados. O `frontend` usa o
Impeccable para revisar e polir telas existentes, o Hallmark ou o Taste para telas novas e o
UI/UX Pro Max para escolher estilo, paleta e fontes. O `reviewer` roda só os comandos de revisão
do Impeccable quando o diff mexe em interface. Em todos os casos, o design system do projeto vale
mais que o gosto do extra. O `pr-writer` e o `docs` passam o texto pelo `humanizador`.

> **Escolha um ou dois.** Hallmark, Taste e UI/UX Pro Max são acionados pelo mesmo tipo de pedido
> ("cria uma página") e seguem regras diferentes; com todos ligados, o Claude pode seguir um num
> pedido e outro no seguinte. Uma combinação que não briga: `impeccable` para o app existente e
> `hallmark` **ou** `taste` para páginas novas. Para desligar um sem desinstalar: `/plugin` →
> disable.

> **Hooks rodam fora da aprovação do modelo.** O Impeccable executa um script a cada edição de
> arquivo, mesmo quando você nega comandos ao Claude. Para uma sessão sem hooks:
> `claude --settings '{"disableAllHooks": true}'`.

## Estrutura do repositório

```
claude-bootstrap/
├── bin/init.mjs                  # instalador (zero dependências)
├── prompt/setup-claude.md        # /bootstrap em arquivo único (gerado)
├── scripts/build-prompt.mjs      # gera o prompt a partir da skill
└── skills/
    ├── bootstrap/
    │   ├── SKILL.md              # fluxo das 4 fases
    │   └── referencias/
    │       ├── diretrizes.md     # G1, G2, G3
    │       ├── arquivos-base.md  # CLAUDE.md, AGENTS.md, settings, memory-bank
    │       ├── agentes.md        # os 11 subagentes
    │       └── comandos.md       # os 6 slash commands
    ├── auditoria/
    │   ├── SKILL.md
    │   ├── eixos/                # checklist de cada eixo
    │   └── templates/            # card de achado + consolidado
    ├── pentest/
    │   ├── SKILL.md
    │   ├── checklist.md          # os 8 padrões (P1–P8)
    │   └── templates/            # card, matriz de rotas, relatório
    ├── humanizador/
    │   ├── SKILL.md              # 27 padrões de texto de IA, em PT-BR
    │   └── LICENSE-humanizer     # licença MIT da origem
    └── auditoria-seguranca/
        ├── SKILL.md              # modos, segurança de execução, perfis, orçamento
        ├── fases/                # 1 reconhecimento · 2 caça · 3–6 validação e relatório
        ├── classes/              # base + 10 domínios de classes de ataque
        ├── referencias/          # glossário PT↔JSON, procedimento de promoção
        ├── scripts/              # schema + validadores + testes (Node, zero deps)
        └── LICENSE-cloudflare    # licença MIT da origem
```

## Créditos

Duas skills deste pacote partem do trabalho de outras pessoas, e os extras continuam sendo delas:

- **[Humanizer](https://github.com/blader/humanizer)**, de Siqi Chen ([blader](https://github.com/blader)),
  é a base do `humanizador`. Os padrões, a ordem em que aparecem e o método de reescrita vêm de lá.
  A versão em português traduz e adapta os exemplos e as listas de palavras, e acrescenta o §10
  (conectivo de redação) e o §19 (decalques do inglês).
- **["Signs of AI writing"](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing)**, guia que o
  [WikiProject AI Cleanup](https://en.wikipedia.org/wiki/Wikipedia:WikiProject_AI_Cleanup) mantém na
  Wikipédia em inglês, é de onde o Humanizer tira a lista de padrões.
- **[security-audit-skill](https://github.com/cloudflare/security-audit-skill)**, da Cloudflare, é a
  base da `auditoria-seguranca`.
- Os extras são instalados direto dos repositórios dos autores:
  [Hallmark](https://github.com/Nutlope/hallmark) ([Nutlope](https://github.com/Nutlope)),
  [Taste Skill](https://github.com/Leonxlnx/taste-skill) ([Leonxlnx](https://github.com/Leonxlnx)),
  [Impeccable](https://github.com/pbakaus/impeccable) ([pbakaus](https://github.com/pbakaus)) e
  [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) ([nextlevelbuilder](https://github.com/nextlevelbuilder)).

## Licença

[MIT](LICENSE). A skill `auditoria-seguranca` é derivada da
[security-audit-skill](https://github.com/cloudflare/security-audit-skill) © Cloudflare, Inc., também
MIT — licença original em [`skills/auditoria-seguranca/LICENSE-cloudflare`](skills/auditoria-seguranca/LICENSE-cloudflare).
A skill `humanizador` é adaptada do [Humanizer](https://github.com/blader/humanizer) © Siqi Chen,
também MIT — licença original em [`skills/humanizador/LICENSE-humanizer`](skills/humanizador/LICENSE-humanizer).
Os extras pertencem aos seus autores e têm licença própria (MIT; o Impeccable é Apache-2.0).
