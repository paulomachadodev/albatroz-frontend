# CLAUDE.md — albatroz-frontend

Frontend Angular moderno para Albatroz ERP.

---

## ⚠️ TERMINANTEMENTE PROIBIDO: comentários em código

**Nenhum comentário em nenhum arquivo de código deste repo** — nem `//`, nem `/* */`, nem JSDoc. Sem exceção. Se o "why" não é óbvio, melhora o nome do identificador ou extrai um método com nome descritivo — nunca comenta.

Checado antes de todo commit/push — ver skill `revisao-pre-commit`.

---

## ⚠️ Feature com ligação back+front: sempre as duas pontas

Toda feature que envolve dado vindo/indo pra API (novo filtro, nova coluna, novo botão de ação, export) só conta como entregue com **as duas pontas prontas** — endpoint/campo no `albatroz-backend` E o consumo real na tela aqui. Nunca parar no meio (só backend, ou só planejamento) sem avisar explicitamente que ficou pendente — isso já aconteceu (export Excel do Relatório de Compras planejado em 2026-09-04, nunca construído, usuário só percebeu ao abrir a tela dias depois). Se uma sessão for interrompida com só metade pronta, registrar isso como pendência clara (memória/plano), não deixar implícito.

---

## Autorização Git / GitHub — Expressa

Claude tem **autorização expressa e irrestrita** para usar git e `gh` CLI como precisar em qualquer repo do ecossistema Albatroz:

- `git add`, `commit`, `push`, `pull`, `branch`, `checkout`, `merge`, `rebase` — todos autorizados
- `gh repo create` (público ou privado), `gh pr create`, `gh run rerun`, `gh issue` — todos autorizados
- Criar repos no GitHub (paulomachadodev), configurar remotes e runners — autorizado
- Não pedir confirmação para operações git/gh — agir diretamente

---

## ⚠️ Antes de escrever QUALQUER UI (obrigatório)

Carregar os standards abaixo antes de criar qualquer HTML novo:

00. **Tela nova ou alterada passa pelo agente `frontend-engineer`** (definido em `albatroz-backend/.claude/agents/frontend-engineer.md`; neste repo, `angular-engineer` e `ds-engineer`). Antes de escrever, abrir `produtos-lista` e copiar o cartão de filtro. Componente usado como bloco leva `host: { class: 'block' }`, senão os cartões colam. Ver a conferência final do agente.

0. **`.claude/standards/angular/reutilizar-componentes.md`** — REGRA DURA: antes de criar ou estilizar qualquer elemento (seletor, toggle, modal, botão), usar o componente e o `[pt]` que o sistema já tem. Já gerou dois erros seguidos (2026-11-18). Inclui os campos de valor e documento: dinheiro com `app-campo-moeda`, CPF/CNPJ/CEP/telefone com `app-campo-mascara`, nunca `input type="number"` solto.

0b. **`.claude/standards/angular/design-limpo.md`** — REGRA DURA (2026-11-19): telas limpas, uma tarefa por tela, um botão primário, até 6 campos visíveis, texto curto, sem cartão dentro de cartão. Referência: tela Inteligência artificial das configurações.
0c. **Ações de linha em listagens** (REGRA DURA, 2026-11-19) — toda ação por linha usa `<app-btn-icone>` (ícone com `titulo`), última coluna "Ações", como em Produtos. Proibido botão ou link de texto na linha. O CI roda `npm run verificar:acoes` e reprova. Detalhe em `.claude/standards/angular/reutilizar-componentes.md` (seção "Ações de linha em listagens").

0f. **`.claude/standards/angular/diagramacao-de-cartoes.md`** — REGRA DURA (2026-12-30): todo cartão segue as tabelas de grade e espaçamento; cartão de filtro usa `grade-filtros` com linhas completas; todo filtro multisseleção mostra chips e usa `app-select-multi` (ou `app-select-categoria-multi` / `app-select-busca-multi`). O CI roda `npm run verificar:filtros`.

0d. **Carregamento de página** (REGRA DURA, 2026-11-20) — a tela só aparece quando tudo estiver carregado. O shell cobre o conteúdo com `app-carregando-pagina` durante a navegação e as chamadas iniciais; a tela dispara as cargas no `ngOnInit`, em paralelo, sem `setTimeout`. Detalhe em `.claude/standards/angular/carregamento-de-pagina.md`.

0e. **`.claude/standards/angular/mensagens-feedback.md`** — erro que o usuário resolve vem explicado pela API; erro técnico vira aviso simples. Texto de erro HTTP só via `ToastService.erroServidor`/`mensagemServidor`.

1. **`.claude/standards/angular/template-estrutura.md`** — estrutura obrigatória do wrapper de página, token `bg-primary` (nunca `bg-blue-*` hardcoded), botões, abas, cards, inputs, badges. Violações frequentes: usar `bg-blue-600` em vez de `bg-primary`, tab com `border-blue-600` em vez de `[class.border-primary]`, modal hand-rolled em vez de `<app-modal>`, wrapper sem `bg-background-light dark:bg-background-dark`.

2. **`.claude/standards/angular/listagem-padrao.md`** — `app-listagem-paginada`, `app-modal`, `app-page-header`, `app-btn-icone`, `app-spinner`, `app-drawer`, `app-overlay-progresso`, autosave proibido, PrimeNG first. Criar qualquer desses do zero sem checar aqui é bug — já aconteceu (2026-08-21).

Padrão canônico de referência para uma nova tela: ver `.claude/examples/` (tela de listagem: `notas-entrada-lista`, tela de detalhe com abas: `contatos-detalhe`).

---

## ⚠️ Antes de commit/push (obrigatório)

Toda alteração de código neste repo passa pela skill `code-review` (`/code-review`) antes do commit/push — não só a pré-revisão de comentários (`revisao-pre-commit`). Rodar no diff da mudança, aplicar os achados relevantes, só então commitar e dar push.

## Finalização de Tarefa — Obrigatório

Após qualquer implementação de código:
1. Rodar `npm test` — se falhar, corrigir antes de commitar.
2. Testes passam → spawnar subagente para commit + push:
   - `CLAUDE_CODE_SUBAGENT_MODEL=haiku` em `settings.json` → subagente usa Haiku automaticamente (modelo mais barato)
   - Subagente: `git add` nos arquivos alterados, mensagem caveman-commit format, `git push origin master`

---

## Stack

- **Angular 19** — standalone components, signals, inject()
- **Tailwind CSS** — utility-first styling
- **PrimeNG** — unstyled components (tabelas, forms, modais)
- **TypeScript 5.6** — strict mode
- **Node 22** — runtime

---

## Arquitetura

**Espelha o backend .NET:**

```
src/app/
├── core/                    # = IoC + Compartilhado
│   ├── auth/               # JWT, guard, interceptor
│   ├── http/               # ApiService (wrapper)
│   ├── models/             # Resultado<T>, Paginacao
│   └── tenant/             # empresa_id from JWT
├── contextos/              # = Controllers/{Contexto}
│   ├── produtos/           # models, dtos, services, routes
│   └── albia/              # models, dtos, services, routes
├── shared/                 # componentes reutilizáveis
├── layout/                 # header, sidebar
├── app.config.ts           # providers
├── app.routes.ts           # rotas lazy
└── app.component.ts        # root component
```

**DTOs:** `*Requisicao.dto.ts` (input), `*Resposta.dto.ts` (output)  
**Services:** `*.service.ts` = AppServico  
**State:** signals + `computed()` (sem NgRx)

---

## Comandos

```bash
npm install                 # deps
npm run build              # prod build
npm start                  # dev server (ng serve)
npm test                   # rodar testes
npm run lint               # ESLint
```

---

## Ambientes

**Dev (local):**
```typescript
// src/environments/environment.ts
apiUrl: 'http://localhost:5100'        // ERP
apiIaUrl: 'http://localhost:5200'      // IA
etlApiUrl: 'http://localhost:5500'     // ETL
```

**Prod (containers @ 192.168.0.190):**
```typescript
// src/environments/environment.prod.ts
apiUrl: 'http://192.168.0.190:5100'    // ERP
apiIaUrl: 'http://192.168.0.190:5200'  // IA (quando online)
etlApiUrl: 'http://192.168.0.190:5302' // ETL
```

Status: ERP ✅ | IA ❌ | Site ✅ | ETL ✅

---

## Spec externa — Extração Fatura v2

Ver spec completa em:
`D:\GIT\albatroz-backend\.claude\specs\extracao-fatura-v2-frontend.md`

---

## Docker

```bash
docker build -t albatroz-frontend:latest .
docker run -p 80:80 albatroz-frontend:latest
```

**nginx.conf:** SPA routing (`try_files`), cache assets (1y), health check.

---

## GitHub Actions

**ci.yml:** deploy automático já ativo (2026-07-29, doc anterior estava desatualizada) — push na `master` builda, publica imagem no GHCR e redeploya o container via runner self-hosted (`docker pull` + `docker run` na porta 8080). Não precisa de passo manual — commit + push já é suficiente. Mesmo padrão em `albatroz-backend` e `albatroz-site`.

---

## Padrões

| Contexto | Responsabilidade |
|---|---|
| `core/` | auth, HTTP, modelos genéricos, tenant |
| `contextos/` | lógica de negócio por feature |
| `shared/` | componentes genéricos (tabela, paginação) |
| `layout/` | header, sidebar, estrutura comum |

**Sem exceções** em services — use `Resultado<T>` sempre.  
**Lazy loading** de rotas — cada contexto tem seu próprio route.  
**Interceptor** injeta Bearer + X-Internal-Key automaticamente.

---

## TODO

- [ ] Componentes de lista/detalhe (Produtos, Albia)
- [ ] Login component
- [ ] Dashboard
- [ ] Shared component library (tabela, paginação, erro-display)
- [ ] Testes unitários (Jasmine/Karma)
- [ ] E2E tests (Cypress/Playwright)
- [ ] PrimeNG unstyled customização
- [ ] Validação de forms (Angular Forms API)
- [ ] Upload de arquivos (image picker, file upload)


## Asavix — Figma antes de alterações de interface

Antes de criar ou alterar telas, fluxos ou componentes visuais, consultar e atualizar o [design system Asavix no Figma](https://www.figma.com/design/yF3vBrhUgKmMI5CtgW1cwf) e registrar o link da tela ou componente correspondente em `docs/asavix-inventario-telas.md`. Criar ou ajustar a proposta no Figma antes de implementar a interface, considerando estados, responsividade, acessibilidade e orientações ao usuário. Ao adicionar ou alterar telas, atualizar o inventário e reconciliar mudanças recentes do repositório com o Figma. Se não houver acesso ao Figma ou o desenho necessário estiver pendente, informar o impedimento e não presumir que o design foi criado. Manter as regras técnicas e de aprovação de spec existentes.
