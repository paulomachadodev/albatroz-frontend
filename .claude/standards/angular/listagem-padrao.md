# Listagem Padrão — Filtro + Tabela Paginada + Drawer

## PrimeNG first (ADR-0006)

Antes de construir qualquer campo de busca/seleção ou controle liga-desliga do zero em Tailwind, checar se o PrimeNG já cobre — `p-select`/`p-multiSelect` (busca + seleção, single ou multi) e `p-toggleswitch` (liga-desliga) são a primeira opção, sempre unstyled + Tailwind via PassThrough (ADR-0003). Só cai pra componente custom quando o PrimeNG genuinamente não cobre o caso. `app-select-busca` e `app-toggle` estão em migração pra esse padrão (ver spec `migracao-primeng.md`) — não criar novo uso deles em tela nova, usar PrimeNG direto.

## Regra geral — checar `shared/components/` antes de criar UI nova

Antes de escrever markup de tabela, paginação, modal, drawer, cabeçalho de página ou spinner numa tela nova, checar `src/app/shared/components/` — se o padrão já existe lá, usar, nunca duplicar hand-rolled. Componentes disponíveis hoje: `listagem-paginada`, `drawer`, `modal`, `page-header`, `spinner`. Se a tela precisa de algo parecido mas não idêntico, preferir estender o componente existente (novo input) a criar um paralelo.

## `app-page-header`

`shared/components/page-header/` — substitui o bloco `<h1>título</h1><p>subtítulo</p>` + botão de ação que era copiado em toda tela de listagem.

```html
<app-page-header titulo="Cadastro de Escolas" subtitulo="Gerencie as escolas usadas nas listas.">
  <button acoes (click)="abrirCriar()">Nova Escola</button>
</app-page-header>
```

`acoes` é slot de projeção pro(s) botão(ões) de ação — cada tela é dona do próprio botão/lógica.

**Atenção display:** componente Angular sem `host: { class: 'block' }` renderiza como `display: inline` por padrão — se ele for filho direto de um container `space-y-*` (Tailwind), o `margin-top` que o `space-y-*` aplica não tem efeito em inline, e os cards colam um no outro. Todo componente novo em `shared/components/` que vai ser usado como bloco (não inline, como o `spinner` que às vezes fica dentro de botão) precisa declarar `host: { class: 'block' }` no `@Component`.

## `app-modal`

`shared/components/modal/` — modal centralizado (backdrop + painel), substitui os backdrops hand-rolled que existiam em cada `*-modal.component.html` de `financeiro/cartoes/`.

```html
<app-modal [aberto]="true" titulo="Categorias de despesa" tamanho="sm" (fechar)="fechar.emit()">
  <!-- conteúdo do modal -->
</app-modal>
```

`tamanho`: `sm | md | lg | 2xl` (mapeia pra `max-w-*`). Se `titulo` não for passado, o componente não renderiza cabeçalho — a tela pode montar o próprio header customizado como conteúdo projetado. Clique no backdrop fecha (emite `fechar`); sem Escape-to-close (nenhum dos modais originais tinha).

## `app-spinner`

`shared/components/spinner/` — substitui os `<div class="animate-spin border-...">` hand-rolled. `tamanho`: `sm | md | lg`. `label` opcional (texto ao lado). `[claro]="true"` quando o spinner fica sobre fundo colorido (ex: dentro de botão primário) — troca a cor da borda pra branco em vez da cor padrão.

Não migrar o padrão de ícone giratório (`<span class="material-symbols-outlined animate-spin">progress_activity</span>`, usado em `login`/`esqueci-senha`/`lista-detalhe`) pra esse componente — é um padrão visual diferente (ícone, não borda), documentado aqui só pra não confundir os dois na hora de escolher.

## `app-listagem-paginada`

Componente genérico em `shared/components/listagem-paginada/` que substitui a listagem manual (filtro + tabela + paginação) hand-rolled em cada tela.

Uso:

```html
<app-listagem-paginada
  [itens]="itens()"
  [carregando]="carregando()"
  [totalRegistros]="totalRegistros()"
  [paginaAtual]="paginaAtual()"
  [totalPaginas]="totalPaginas()"
  [tamanhoPagina]="tamanhoPagina()"
  tituloVazio="Nenhum registro encontrado"
  (paginaMudou)="carregar($event)"
  (tamanhoPaginaMudou)="aoMudarTamanhoPagina($event)">

  <div filtros class="grid ...">
    <!-- campos de filtro + botões Filtrar/Limpar, próprios de cada tela -->
  </div>

  <ng-template #cabecalho>
    <tr class="uppercase"><th>...</th></tr>
  </ng-template>

  <ng-template #linha let-item>
    <tr><td>{{ item.campo }}</td></tr>
  </ng-template>

</app-listagem-paginada>
```

**Cabeçalho de coluna sempre em maiúsculo** (regra confirmada 2026-08-27) — o `<thead>` do próprio `app-listagem-paginada` já aplica `uppercase` (cascata normal de CSS pros `<th>` filhos), não precisa repetir `class="uppercase"` na `<tr>` de cada tela.

**Causa raiz de um bug real (2026-08-27):** qualquer `<th>` que usa `app-th-ordenavel` ficava fora do padrão porque o template desse componente é um `<button>` — o *user-agent stylesheet* do navegador reseta `text-transform: none` em elementos de formulário (`button`/`input`/`select`), quebrando a herança só nessas colunas. Corrigido colocando `uppercase` direto no `<button>` de `th-ordenavel.component.html` (com `normal-case` no `<span>` do ícone `material-symbols-outlined`, que depende de ligadura em minúsculo pra funcionar — nunca deixar `uppercase` alcançar esse span). Se um componente novo puser texto dentro de `<button>`/`<select>`/`<input>` num `<th>`, replicar esse padrão (uppercase explícito no elemento de formulário), não assumir que a herança do `<thead>` basta.
```

- `filtros` é um slot de projeção — o componente só renderiza o card externo, cada tela monta seus próprios campos.
- `#cabecalho` e `#linha` são `TemplateRef` projetados via `@ContentChild` — o componente cuida da estrutura `<table>`, do loading e do empty state.
- Use sempre que a tela for uma listagem com filtro + tabela + paginação Prev/Next. Não recriar esse shell manualmente.

**Sem rolagem lateral (2026-12-07):** a listagem cabe em 1366px e 1920px com o menu aberto; o componente já reduz o respiro abaixo de 1600px. Na tela, junte colunas afins (uma em cima da outra), use `whitespace-nowrap` só em datas, valores e selos curtos e nunca esconda dado nem ação.

## `app-th-ordenavel` — cabeçalho de coluna ordenável

`shared/components/th-ordenavel/` — helper visual pra ordenação por coluna, pensado pra ser usado DENTRO do `<th>` que a própria tela já projeta em `#cabecalho` do `app-listagem-paginada`. O `app-listagem-paginada` em si não muda nada — ele não sabe (e não precisa saber) quais colunas são ordenáveis, isso é decisão de cada tela.

```html
<ng-template #cabecalho>
  <tr>
    <th>
      <app-th-ordenavel campo="protocolo" [ordenacaoAtual]="ordenacaoAtual()" (ordenar)="aoOrdenar($event)">
        Protocolo
      </app-th-ordenavel>
    </th>
    <th>Nome</th> <!-- coluna sem ordenação: th normal, sem o componente -->
  </tr>
</ng-template>
```

```typescript
ordenacaoAtual = signal<Ordenacao | null>(null);

aoOrdenar(ordenacao: Ordenacao) {
  this.ordenacaoAtual.set(ordenacao);
  this.paginaAtual.set(1);
  this.carregar();
}
```

- `campo`: chave lógica da coluna (nome do campo que o backend espera pra ordenar).
- `ordenacaoAtual`: `{ campo, direcao: 'asc'|'desc' } | null` — a tela é dona do estado, o componente só reflete visualmente.
- `(ordenar)`: emite a nova ordenação no clique; a tela decide o que fazer (geralmente recarregar a página 1 com o novo `sort`).
- Ícone `material-symbols-outlined`: `unfold_more` (não ordenado), `arrow_upward`/`arrow_downward` (ordenado). Clique alterna asc → desc → asc (2 estados, sem voltar pra "não ordenado" depois do primeiro clique).
- Colunas que não devem ser ordenáveis continuam `<th>` normal, sem o componente — 100% opt-in, não muda nenhuma tela existente que não usa.

## Container de página — sempre `w-full`, nunca `max-w-*`

O `<div>` logo abaixo do wrapper `flex-1 overflow-y-auto` (que segura breadcrumb + `app-page-header` + conteúdo) é sempre `class="w-full space-y-8"`. Nunca adicionar `max-w-3xl`/`max-w-*` nele — isso empurra o card pra esquerda e deixa a tela com sobra de espaço em branco, fora do padrão das outras telas de administração (`usuarios-lista`, `perfis-lista`). Se um formulário específico precisar de largura menor, limitar a largura no elemento do formulário em si (dentro do card), não no container da página.

## Ações da linha (tabela de listagem)

Botão de ação na última coluna (`text-right`) segue sempre o mesmo estilo, incluindo ações que desativam/bloqueiam (`Inativar`, `Bloquear`):

```html
<button (click)="acao(item)" class="text-xs font-bold text-primary hover:underline">Rótulo</button>
```

Cor vermelha (`text-red-600`/`text-rose-600`) é reservada só pra exclusão definitiva de registro (ver `lista-detalhe`/`categoria-modal`), nunca pra inativar/bloquear — essas são reversíveis e usam `text-primary`, igual `usuarios-lista` (`Bloquear`/`Desbloquear`).

Link de texto é pra **1 ação só** por linha/card. A partir de 2 ações no mesmo lugar (célula de tabela, card de item, etc.), usa `app-btn-icone` (abaixo) — link de texto empilhado/lado-a-lado com outro não é o padrão.

## `app-btn-icone` — botão quadrado de ação (2+ ações no mesmo lugar)

`shared/components/btn-icone/` — quadrado `w-8 h-8 rounded-lg`, ícone `material-symbols-outlined` centralizado, pensado pra agrupar múltiplas ações compactas onde um link de texto não cabe (card de imagem, célula de ação com mais de 1 botão).

```html
<div class="flex gap-1">
  <app-btn-icone icone="delete" titulo="Excluir" variante="perigo" (clicar)="excluir(item)"></app-btn-icone>
  <app-btn-icone icone="star" titulo="Tornar capa" (clicar)="tornarCapa(item)"></app-btn-icone>
</div>
```

`variante`: `neutro` (padrão, cinza) | `perigo` (vermelho — mesma regra de cor acima: só pra ação destrutiva/irreversível). `titulo` vira `title` do `<button>` (tooltip nativo, sem texto visível). `desabilitado` desabilita e aplica opacidade.

**Não usar `[class.algo/com-barra]` nem `[class.dark:hover:algo]`** em nenhum componente Angular — o parser de template (`NG5002`) não aceita `/` nem `:` extra dentro do binding `[class.X]`. Pra classe condicional com esses caracteres (opacidade Tailwind `bg-primary/5`, variantes `dark:hover:`), usa `[class]="condicao ? 'classes...' : 'outras...'"` (string inteira, não binding por classe individual) — ver exemplo em `btn-icone.component.html`.

Ainda não migrado (não é regressão, é lacuna): `produtos-lista` não tem coluna de ações — a linha inteira navega pro detalhe no click. Quando a tela ganhar ações rápidas (ex: excluir sem abrir detalhe), usar `app-btn-icone` desde o início, não link de texto.

## Liga/desliga — toggle, nunca checkbox cru (em migração pra `p-toggleswitch`)

Único padrão aceito pra qualquer liga/desliga binário do sistema — habilitar/desabilitar produto num marketplace, ativo/inativo, **e também controle de "selecionar tudo"/"habilitar todos" em cabeçalho de listagem/tabela** (regra estendida 2026-09-09, gatilho: checkbox de header em `compras-lista`). Nunca `<input type="checkbox">` cru estilizado à mão pra nenhum desses casos, nem outro switch do zero.

Componente de destino é `p-toggleswitch` (PrimeNG unstyled + Tailwind, ver ADR-0006) — hoje ainda existe `app-toggle` (`shared/components/toggle/`, switch estilo slider `role="switch"`) em 19 arquivos, em migração faseada (spec `migracao-primeng.md`). Não criar novo uso de `app-toggle` em tela nova — usar `p-toggleswitch` direto.

```html
<app-toggle [valor]="produto.habilitado" [label]="'Habilitado'" [desabilitado]="salvando()"
            (valorMudou)="aoAlternar($event)"></app-toggle>
```

`valor`/`label`/`desabilitado` são inputs; `valorMudou` emite o novo booleano no clique — a tela decide se isso dispara request imediato (ação de lista, como os itens de lista escolar) ou só marca estado sujo (campo de formulário atrás do botão Salvar, ver seção acima).

**Não confundir com checkbox de seleção de linha** (marcar 1+ itens numa listagem pra ação em lote, ex: gerar pedido de compra em `compras-lista`) — isso é seleção múltipla de itens, não liga-desliga binário, continua checkbox comum por linha (avaliar migração pra `p-checkbox` unstyled só por consistência visual, sem trocar a semântica).

## `app-campo-hint` — explicação de campo (balãozinho "?")

`shared/components/campo-hint/` — bolinha "?" ao lado do label, mostra explicação num popover só no hover/click. Padrão obrigatório pra qualquer explicação de campo que hoje vira texto solto embaixo do input — o label do campo fica curto (nome só), a explicação (regra, formato esperado, o que acontece) vai pro hint, não pro corpo do form.

```html
<label class="text-xs font-bold text-slate-500 uppercase tracking-wide inline-flex items-center gap-1">
  Percentual
  <app-campo-hint texto="Positivo = acréscimo, negativo = desconto. Aplicado sobre o preço de venda ou custo, conforme o Cálculo escolhido acima."></app-campo-hint>
</label>
```

## `app-menu-dropdown` — botão com submenu (ações em massa, ações agrupadas)

`shared/components/menu-dropdown/` — botão primário com seta que abre uma lista de ações relacionadas. Usa quando o `acoes` do `app-page-header` teria 3+ botões que fariam mais sentido agrupados (ex: "Ações em massa" reunindo Importar, Exportar, Alterar em massa) em vez de um botão por ação disputando espaço no header.

```html
<app-page-header titulo="Produtos" subtitulo="...">
  <app-menu-dropdown acoes>
    <span rotulo>Ações em massa</span>
    <div itens>
      <button type="button" (click)="acao()" class="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
        <span class="material-symbols-outlined text-base">upload_file</span>
        Rótulo da ação
      </button>
      <!-- item desabilitado ("em breve"): mesma estrutura trocando <button> por <div class="... text-slate-400 cursor-not-allowed">, sem (click) -->
    </div>
  </app-menu-dropdown>
</app-page-header>
```

Não usar pra 1-2 ações — aí o botão único (padrão antigo, ver exemplo no topo do arquivo) continua mais direto.

## `app-overlay-progresso` — bloqueio de tela em operação demorada

`shared/components/overlay-progresso/` — tela toda escurecida (`fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]`) com ícone giratório grande + mensagem, trava interação (nada por trás é clicável, cobre até o header). Usa em qualquer sequência de requests que demore (upload de várias imagens, confirmação de lote) — sem isso o usuário não sabe se a ação está rodando.

```html
<app-overlay-progresso [visivel]="enviando()" mensagem="Enviando imagens..."
                        [concluidas]="feitas()" [total]="totalArquivos()"></app-overlay-progresso>
```

`concluidas`/`total` são opcionais — se `total` for 0 (padrão), some o contador "X/Y (Z%)" e mostra só o spinner+mensagem (bom pra operação de request único tipo confirmar um lote, sem sub-etapas pra contar).

**Não confundir** com `app-spinner` (inline, pequeno, não bloqueia nada) nem com o ícone giratório usado em `login`/`lista-detalhe` (mesmo ícone `progress_activity`, mas sem o backdrop/bloqueio — aquele é decoração inline, este é modal de bloqueio).

## Tamanho de página

Padrão: opções `[10, 50, 100]`, default `10`.

Exceção documentada: `listas-lista` (Lista Escolar) mantém default `20` — tela já em produção antes desse padrão, evitando regressão de comportamento.

## Drawer vs. página separada

`app-drawer` (`shared/components/drawer/`) — painel lateral direito, mesmo padrão visual de overlay do `categoria-modal` (backdrop + blur), mas ancorado à direita e com scroll lock via `effect()`.

- **Use drawer** quando o registro editado é "flat" — poucos campos, sem sub-navegação ou coleções aninhadas (ex: Escola: nome/bairro/cidade/parceira).
- **Use página separada** quando o registro tem coleções aninhadas que precisam de espaço de tela real (ex: Lista Escolar tem `itens`, por isso `lista-detalhe` continua sendo página, não drawer).

## Botão Salvar explícito (padrão atual — 2026-07-31)

Decisão do usuário: **nenhum CRUD novo/tocado usa autosave**. Formulário (drawer ou página) acumula as mudanças em memória e só grava no `POST`/`PATCH` quando o usuário clica em **Salvar**.

- Botão "Salvar" sempre visível no rodapé do drawer/form, desabilitado enquanto o form for inválido ou uma request estiver em andamento.
- Botão "Cancelar" descarta as mudanças em memória e fecha o drawer/tela — sem chamada de API.
- Nada de `setTimeout`/`debounce` disparando save sozinho, nem toggle salvando imediato — toggle também só entra no payload do Salvar.
- Vale para criar e editar igual — ver seção "Drawer único criar/editar" abaixo.

```typescript
salvando = signal(false);

salvar() {
  this.salvando.set(true);
  const payload = { nome: this.nome, ativo: this.ativo, parceira: this.parceira };
  const request = this.modo() === 'criar'
    ? this.service.criar(payload)
    : this.service.atualizar(this.id()!, payload);

  request.subscribe({
    next: () => { this.salvando.set(false); this.fecharDrawer(); this.recarregar(); },
    error: () => this.salvando.set(false)
  });
}

cancelar() {
  this.fecharDrawer(); // sem side-effect de rede
}
```

**Migração:** telas antigas construídas com autosave por campo (debounce `setTimeout`) continuam funcionando como estão — não é pra sair reescrevendo tudo de uma vez. Auditoria completa de migração está em backlog (`.claude/contexts/projeto/backlog-autosave.md`). Toda tela **nova** ou **tocada** por uma mudança não-trivial já nasce/migra pro botão Salvar.

**Achado 2026-08-21**: essa regra vale mesmo quando o registro editado tem várias seções/abas dentro da mesma tela (ex: produto com abas Complementos/Web/Fornecedores). É **1 botão Salvar pro registro inteiro** (ex: "Concluir edição" no topo), não 1 por seção/aba — vira exatamente o autosave-disfarçado que essa regra proíbe se cada bloco tiver o próprio "Salvar". Exceção: ações de lista que já são atômicas por natureza (adicionar/remover/marcar principal um item de uma coleção, tipo fornecedor de produto ou imagem) continuam efetivando na hora, como sempre foi — a regra é sobre campo de formulário, não sobre ação de lista.

## Drawer único criar/editar

Reaproveitar o mesmo drawer/form pros modos "criar" e "editar" — não duplicar componente. O form mostra **todos os campos de uma vez** (nada de campo mínimo primeiro e revelar o resto depois, esse padrão de autosave-progressivo foi abandonado). O que muda entre os dois modos é só:

- Título do drawer ("Nova Escola" vs "Editar Escola")
- Estado inicial do form (vazio/default vs pré-preenchido com o registro)
- A chamada feita no Salvar (`criar()` vs `atualizar(id)`)

```typescript
modo = signal<'criar' | 'editar'>('criar');
registroEmEdicao = signal<Escola | null>(null);

abrirCriar() {
  this.modo.set('criar');
  this.registroEmEdicao.set(null);
  this.resetForm();
  this.drawerAberto.set(true);
}

abrirEditar(escola: Escola) {
  this.modo.set('editar');
  this.registroEmEdicao.set(escola);
  this.preencherForm(escola);
  this.drawerAberto.set(true);
}
```

## Diagramação do cartão de filtro

Grade, larguras, ordem e botões: `diagramacao-de-cartoes.md` (REGRA DURA).

## Filtros populados — dropdown com busca (atualizado 2026-09-09 — PrimeNG first)

Todo filtro cujo valor vem de uma lista de opções do backend (escola, série, status vindo de tabela, marca, fornecedor, etc.) deve ser um **select com busca embutida** (searchable combobox/autocomplete) — nunca um `<input>` de texto livre torcendo pra bater com ILIKE no backend, e nunca um `<select>` HTML simples quando a lista de opções pode crescer (dezenas+).

- Fonte das opções: endpoint dedicado do domínio, **não** o cadastro inteiro — o filtro só deve oferecer valores que realmente existem no recorte listado, não todo o cadastro mestre. Excecão: quando o endpoint dedicado já é o cadastro paginado com filtro de texto (ex: `/v1/marcas`, `/v1/contatos?tipo=Fornecedor`), reusar esse em vez de criar um `/busca` capado (ver caso Compras abaixo).
- Componente: `p-select` (single) ou `p-multiSelect` (multi) do PrimeNG, unstyled + Tailwind via PassThrough (ADR-0006) — nunca criar novo uso de `app-select-busca` (legado, em migração, ver spec `migracao-primeng.md`).
- Volume grande de opções (centenas/milhares — ex: 469 marcas, 3908 fornecedores em Compras): `[lazy]="true" [virtualScroll]="true"` no `p-select`, backend servindo via endpoint paginado com filtro de texto (`onFilter`/`onLazyLoad` chamando a API com offset/página). Nunca tentar carregar a lista inteira de uma vez nesse volume, nem travar num `LIMIT` fixo baixo (ex: 20) que corta opção sem aviso — isso é exatamente a queixa que motivou essa regra (marca sumindo da lista ao abrir o filtro em branco).
- Multi-seleção (`app-select-multi`, com chips) quando o negócio pedir filtrar por mais de um valor ao mesmo tempo (ex: várias marcas de uma vez) — decisão por campo, não padrão automático; a maioria dos filtros continua single-select.
- Filtro de texto livre continua OK só quando o campo é realmente texto livre no domínio (não vem de uma lista fechada de opções).

## Preservar estado da listagem ao voltar da tela de detalhe (padrão 2026-08-31)

Toda tela de listagem que navega pra uma tela de detalhe (editar registro, incluir foto, etc.) precisa restaurar filtro/página/ordenação quando o usuário volta — nunca resetar a busca do zero. Padrão: um campo `estadoLista` no *service* da feature (sobrevive à destruição do componente de listagem, ao contrário de uma property do próprio componente), salvo a cada `carregar()` e restaurado no `ngOnInit()` se existir.

```typescript
// no service da feature
export interface EstadoListaX {
  filtro: FiltroX;
  pagina: number;
  tamanhoPagina: number;
}

@Injectable({ providedIn: 'root' })
export class XService {
  estadoLista: EstadoListaX | null = null;
}
```

```typescript
// no componente de listagem
ngOnInit() {
  const estado = this.service.estadoLista;
  if (estado) {
    this.filtro = { ...estado.filtro };
    this.tamanhoPagina.set(estado.tamanhoPagina);
    this.carregar(estado.pagina);
  } else {
    this.carregar();
  }
}

private salvarEstado(pagina: number) {
  this.service.estadoLista = { filtro: { ...this.filtro }, pagina, tamanhoPagina: this.tamanhoPagina() };
}

carregar(pagina = 1) {
  this.salvarEstado(pagina); // sempre salva antes/durante o load, não só no "Filtrar"
  // ... request
}
```

**Achado real (2026-08-31, `produtos-lista`):** o `estadoLista` já existia com esse formato, mas só guardava os **ids** dos filtros (`filtro.idMarca`, `filtro.idFornecedor`). Isso bastava pra reaplicar o filtro na API — os produtos vinham filtrados certinho — mas os widgets `app-select-busca` (que exibem o **rótulo** selecionado, não o id) voltavam em branco, dando a impressão de que o filtro tinha sumido. Qualquer filtro que use `app-select-busca` (ou outro widget que precise de rótulo, não só id, pra se exibir) tem que guardar a **opção inteira** (`OpcaoSelectBusca` — `{ id, nome }`) no estado, além do id no objeto `filtro`, e restaurar o signal do widget (`this.marcaFiltro.set(estado.marcaSelecionada ?? null)`) junto no `ngOnInit()` — não só o `filtro` puro. Toggles/`<select>` HTML que já leem direto de `filtro.campo` (ex: `[valor]="filtro.comEstoque === true"`) não têm esse problema, só os widgets com signal de exibição próprio.

## Botões Filtrar/Limpar — sempre abaixo dos campos, alinhados à direita (padrão 2026-08-27)

Nunca colocar o botão "Filtrar"/"Limpar" como célula dentro da grid de campos (`<div class="flex items-end gap-2">` misturado nas colunas) — isso empurra o botão pra onde sobrar espaço, e quebra o alinhamento quando algum campo é condicional. Padrão fixo: a grid de campos só tem campos, e uma segunda `<div>` fora da grid (mas dentro do slot `filtros`) reúne os botões, alinhados à direita:

```html
<div filtros class="space-y-4">
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
    <!-- só campos aqui, nenhum botão -->
  </div>
  <div class="flex justify-end gap-2">
    <button (click)="aplicarFiltros()" class="px-4 py-2 rounded-lg bg-primary text-white font-bold text-sm hover:bg-primary/90 transition-all">Filtrar</button>
    <button (click)="limparFiltros()" class="px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-sm hover:bg-slate-200 dark:hover:bg-slate-700 transition-all">Limpar</button>
  </div>
</div>
```

Campo condicional (ex: um filtro de período que só aparece quando outro select está num valor específico) entra **dentro da mesma grid** de campos via `@if`, nunca como uma segunda `<div class="grid ...">` empilhada abaixo — isso insere uma linha inteira nova e empurra tudo que vem depois. Deixar a grid ter colunas suficientes (ex: `lg:grid-cols-6`) pra o campo condicional caber na mesma ou próxima linha sem estourar o número de linhas.

**Slot `filtrosBotoes` — botões nunca entram no bloco colapsável (achado 2026-09-17).** `app-listagem-paginada` recolhe o card de filtros no desktop quando o conteúdo não cabe numa linha (`ALTURA_MAX_UMA_LINHA_PX = 100`, ver `listagem-paginada.component.ts`), clampando pra `md:max-h-[84px]`. Se o botão Filtrar/Limpar estiver dentro do mesmo `<div filtros>` que a grid de campos (padrão antigo), ele é cortado junto sempre que o total (grid + botões) passar de 100px — exatamente o que aconteceu em `contatos-lista` (2 campos + botões passou de 100px). `produtos-lista` não sofria isso só porque a grid de 8 colunas cabe tudo numa linha só, por sorte de layout, não por causa de fix específico. Padrão correto: o slot `[filtrosBotoes]` (irmão de `[filtros]`, direto dentro de `<app-listagem-paginada>`) renderiza **fora** do wrapper clampado, sempre visível:

```html
<app-listagem-paginada ...>
  <div filtros>
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
      <!-- só campos aqui -->
    </div>
  </div>
  <div filtrosBotoes class="flex justify-end gap-2 mt-4">
    <button (click)="aplicarFiltros()" class="px-4 py-2 rounded-lg bg-primary text-white font-bold text-sm hover:bg-primary/90 transition-all">Filtrar</button>
    <button (click)="limparFiltros()" class="px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-sm hover:bg-slate-200 dark:hover:bg-slate-700 transition-all">Limpar</button>
  </div>
  ...
</app-listagem-paginada>
```

Toda tela nova usa esse slot desde o início. Telas antigas que ainda têm os botões dentro de `[filtros]` (a maioria, migração não feita em massa) continuam funcionando como estão — migrar só quando a tela for tocada por outro motivo ou se o corte for reportado.

## Toda página com fetch no `ngOnInit` nasce com `carregando = signal(true)` (regra 2026-09-17)

Qualquer componente de página roteada que busca dado assíncrono no `ngOnInit()` — dashboard com cards, tela de detalhe, qualquer tela que não seja só formulário estático — precisa gatear o conteúdo principal atrás de `carregando()`, mesmo fora do padrão `app-listagem-paginada` (que já resolve isso sozinho via seu próprio input `[carregando]`).

**Bug real que motivou a regra (2026-09-17, `BalancoDashboardComponent`):** a tela tinha 2 requests independentes (`meta`, `focoParados`) sem nenhum `carregando`. Os cards de atalho (estáticos, sem dado) renderizavam na hora; o card "Meta de contagem" (que vem *antes* deles no HTML) só aparecia quando a API respondia — empurrando os botões pra baixo depois que a tela já parecia carregada. Usuário clicava onde o botão estava e errava, porque o layout mudou embaixo do dedo.

**Padrão:**

```typescript
carregando = signal(true);

ngOnInit() {
  this.carregando.set(true);
  forkJoin({
    a: this.serviceA.obter().pipe(catchError(() => of(null))),
    b: this.serviceB.obter().pipe(catchError(() => of(null)))
  }).subscribe(({ a, b }) => {
    this.dadosA.set(a?.dados ?? null);
    this.dadosB.set(b?.dados ?? null);
    this.carregando.set(false);
  });
}
```

Se a tela faz 2+ requests independentes que alimentam conteúdo acima da dobra/acima de algo clicável, usa `forkJoin` (com `catchError` em cada um pra não abortar tudo se 1 falhar) — nunca deixa cada `.subscribe()` solto controlando pedaços diferentes da tela, isso é exatamente o que causa o layout shift.

**Template — skeleton, não texto solto:** enquanto `carregando()`, mostra placeholder do mesmo tamanho/posição do conteúdo final (`animate-pulse`, já usado em `estoque-dashboard`), nunca só texto "Carregando..." (não ocupa o espaço real, o shift acontece igual quando o conteúdo de verdade chega). Padrão:

```html
@if (carregando()) {
  <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 h-32 animate-pulse"></div>
  <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
    @for (i of [0,1,2]; track i) {
      <div class="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 h-32 animate-pulse"></div>
    }
  </div>
} @else {
  <!-- conteúdo real, mesma estrutura/alturas aproximadas do skeleton acima -->
}
```

**Não confundir com `app-spinner`** (inline, ação pontual tipo botão salvando) nem `app-overlay-progresso` (bloqueia a tela inteira numa operação em andamento, ex. upload em lote) — este padrão aqui é especificamente pra "tela ainda não tem dado suficiente pra desenhar o layout final", resolvido com skeleton do tamanho certo, não com um spinner genérico no meio da tela (que não reserva o espaço do conteúdo final e ainda causa shift quando o conteúdo chega).

Rollout: aplicado em `balanco-dashboard` (2026-09-17). Resto do sistema (~33 componentes de página) ainda não auditado por completo — aplicar toda vez que uma tela existente for tocada por outro motivo, ou se o usuário reportar o mesmo sintoma (clique errando porque o layout mudou).

## Densidade de filtros — nunca campo isolado ocupando linha própria (regra 2026-09-04)

**Atualização de 2026-11-18:** ao diagramar filtros no desktop, usar uma grade de 12 colunas e distribuir os campos para completar a linha. Dar mais espaço à descrição e o necessário aos demais campos, sem cortar datas ou valores. Ajustar a distribuição conforme campos condicionais; em telas menores, reorganizar as colunas para preservar a legibilidade.

Em uma grade de 12 colunas, dimensione o espaço de cada campo conforme seu conteúdo. Um select booleano/status (`Sim/Não/Todos`, 1 palavra) precisa de menos espaço que texto livre; evite deixar um campo sozinho em uma linha com espaço vazio.

Regra prática: distribua os `col-span` de acordo com o número e o conteúdo dos filtros, somando 12 em cada linha no desktop quando os campos couberem legivelmente. Redimensione os spans quando um campo condicional aparecer.

Isso vale só pra grid de **filtro** (topo da listagem) — não se aplica a formulário de cadastro/drawer, onde 1 campo por linha pode ser certo pra legibilidade dependendo do campo.
