# Reutilizar componentes conhecidos (REGRA DURA)

Decidida pelo usuário em 2026-11-18, depois de dois erros seguidos na tela Estratégia editorial: um seletor múltiplo do PrimeNG usado sem o estilo do sistema (campo truncado e escrito "empty") e, na correção, botões novos inventados quando o sistema já tinha o seletor múltiplo padrão.

**Antes de criar ou estilizar qualquer elemento de UI, procurar o que o sistema já tem e usar igual.** Só criar algo novo quando nada serve, e dizer em uma linha, antes de escrever, o que foi procurado e por que não serviu.

## Procedimento

1. Procurar em `src/app/shared/components/`, `src/app/shared/utils/` e, com `grep`, em `src/app/contextos/` por tela que já tenha o mesmo tipo de campo (`grep -rn "p-multiSelect\|p-select\|p-toggleSwitch\|app-modal" src/app`).
2. Se existir tela com o mesmo elemento, copiar o padrão dela (mesmo componente, mesmo `[pt]`, mesmas propriedades), não reescrever.
3. Se o padrão estiver preso a uma tela ou contexto específico (`contextos/.../utils`), mover para `shared/` e importar de lá, em vez de copiar uma terceira vez.
4. Componente PrimeNG com `[unstyled]="true"` **sempre** leva o `[pt]` do sistema. Sem `[pt]` o campo aparece sem estilo. Cada componente PrimeNG tem partes próprias (o `p-multiSelect` tem `label`, `header`, `pcFilter`, `option`, `pcOptionCheckbox`...); o `[pt]` do `p-select` não serve para ele.
5. Se for criar um padrão novo, registrá-lo na tabela abaixo no mesmo commit.

## Inventário (atualizar sempre que mudar)

### Componentes compartilhados (`src/app/shared/components/`)
| Preciso de | Usar |
|------------|------|
| Janela de diálogo | `app-modal` |
| Gaveta lateral | `app-drawer` |
| Listagem com paginação | `app-listagem-paginada` (mais `app-th-ordenavel`, `app-colunas-configuraveis`) |
| Cabeçalho de página e trilha | `app-page-header`, `app-breadcrumb` |
| Botão de ícone / ação de linha | `app-btn-icone` |
| Carregando | `app-spinner`, `app-overlay-progresso` |
| Ligar/desligar | `app-toggle` (ou `p-toggleSwitch` com `PT_TOGGLE`/`PT_TOGGLE_SELECIONAR`) |
| Escolha única com busca no servidor | `app-select-busca` |
| Escolha múltipla com lista carregada (qualquer filtro ou formulário) | `app-select-multi` |
| Chip de item escolhido (interno dos seletores múltiplos) | `app-chip-selecionado` |
| Escolha múltipla com busca no servidor | `app-select-busca-multi` |
| Escolha múltipla de categorias | `app-select-categoria-multi` |
| **Valor em dinheiro (digitar)** | `app-campo-moeda` com `moeda="BRL"` (`R$ 12,00`) ou `moeda="USD"` (`$5.00`); `[casas]` para mais decimais (custo de IA usa 4) |
| **CPF, CNPJ, CEP, telefone (digitar)** | `app-campo-mascara` com `tipo="cpf"`, `"cnpj"`, `"cpfCnpj"` (decide pelo tamanho), `"cep"` ou `"telefone"` |
| Valor ou documento só para mostrar | pipes `moeda` e `mascara` (`shared/pipes/formatacao.pipes.ts`) |
| Validar CPF, CNPJ, CEP | `cpfValidator`, `cnpjValidator`, `cpfCnpjValidator`, `cepValidator` (`shared/utils/validadores-documento.ts`) |
| Texto de ajuda de campo | `app-ajuda-campo`, `app-campo-hint` |
| Botão "Ajuda" que abre o artigo da tela | `app-botao-ajuda` com `artigo="..."`; artigos em `contextos/ajuda/artigos/`, imagens com `npm run ajuda:prints` |
| Dias da semana (chips D S T Q Q S S, máscara de bits, atalhos) | `app-seletor-dias-semana`; regras em `shared/utils/horario-acesso.util.ts` |
| Lista de faixas de horário (dias, início, fim, 2 por dia) | `app-editor-faixas-horario` (`somenteLeitura` para só mostrar, `semDias` para só horas) |
| Datas com horário especial ou fechado (dias especiais, liberações pontuais) | `app-excecoes-horario` (`compacto` no drawer) |
| Rodapé fixo de salvamento (Salvar, Descartar, aviso de alterações não salvas) | `app-barra-salvar` (`alterado`, `salvando`, `desabilitado`, `podeEditar`, `comDescartar`; saídas `salvar`, `descartar`). A tela estende `ConfiguracaoFormularioBase` (detecta alteração, `marcarSalvo()`, `descartarAlteracoes()` com `recarregarDados()`, aviso ao fechar a aba) e a rota usa `canDeactivate: [configuracaoAlteradaGuard]`. Colocar a barra por último, fora do cartão, em contêiner com `space-y-*`. Sem autosave |
| Menu suspenso | `app-menu-dropdown` |
| Gráfico de barras | `app-grafico-barras` |
| Recortar foto redonda de pessoa (arrastar, zoom, pinça) | `app-recorte-foto`; limites em `shared/utils/recorte-foto.util.ts` |
| Esconder valores sensíveis no Início (olho) | `app-botao-valores-ocultos` e `ValoresOcultosService` (`contextos/dashboard`) |
| Leitura de código de barras / teclado numérico | `app-leitor-codigo-barras`, `app-teclado-numerico` |

### Estilos `[pt]` do PrimeNG (use com `[unstyled]="true"`)
| Componente PrimeNG | Constante | Onde está |
|--------------------|-----------|-----------|
| `p-select` (lista fixa) | `PERFIL_SELECT_PT` | `shared/utils/pt-select.ts` |
| `p-toggleSwitch` | `PT_TOGGLE` (e `PT_TOGGLE_SELECIONAR`, menor, para seleção em tabela) | `shared/utils/pt-toggle.ts` e `contextos/balanco/utils/pt-toggle-selecionar.util.ts` |
| `p-select` de categoria | `PT_SELECT_CATEGORIA` | `contextos/balanco/utils/categoria-select.util.ts` |
| `p-select` com busca (lista longa) | `PT_SELECT_FILTRO` | `shared/utils/pt-select-filtro.ts`. Usar com `[filter]="true"` |

Pendência de organização: mover `PT_TOGGLE_SELECIONAR` e `PT_SELECT_CATEGORIA` para `shared/utils/` na próxima vez que alguém mexer neles.

## Multisseleção mostra chips (REGRA DURA, decidida em 2026-12-30)

Todo campo de múltipla escolha mostra um chip por item, com remoção pelo chip. Usar `app-select-multi` (lista carregada: `[opcoes]`, `campoRotulo`, `campoValor`, `agrupado`, `comBusca`, com `ngModel` ou `formControlName`), `app-select-categoria-multi` (categorias, sobre o anterior) ou `app-select-busca-multi` (busca no servidor). Os três usam `app-chip-selecionado`. Proibido `p-multiSelect` direto na tela e grupo de checkboxes como filtro; `npm run verificar:filtros` reprova o primeiro.

## Anti-padrões que já aconteceram
- `p-multiSelect` com o `[pt]` do `p-select`: campo truncado e "empty" na tela.
- Botões em linha criados do zero no lugar do seletor múltiplo padrão.
- `<label>` envolvendo `p-toggleswitch`: o clique no interruptor alterna duas vezes e parece que não funciona (2026-12-05). Usar o toggle com `inputId` e um `<label for>` ao lado, nunca por fora.
- Seletor de toggle com variante CSS `has-[:checked]` que não pega no elemento do PrimeNG: o toggle não ficava azul.
- Modal escrito à mão em vez de `app-modal` (2026-08-21).

## Campos de valor e de documento (REGRA DURA, decidida em 2026-11-18)

Todo campo de **dinheiro**, **CPF, CNPJ, CEP e telefone** usa os modelos prontos abaixo. Proibido `<input type="number">` ou `<input type="text">` solto para esses dados.

| Dado | Como digitar | Como mostrar | Exemplo |
|------|--------------|--------------|---------|
| Reais | `<app-campo-moeda moeda="BRL" formControlName="...">` | `{{ v \| moeda:'BRL' }}` | `R$ 12,00`, `R$ 1.234,50` |
| Dólares | `<app-campo-moeda moeda="USD">` (`[casas]="4"` para custos pequenos) | `{{ v \| moeda:'USD' }}` | `$5.00`, `$0.0500` |
| CPF | `<app-campo-mascara tipo="cpf">` | `{{ v \| mascara:'cpf' }}` | `093.878.857-47` |
| CNPJ | `tipo="cnpj"` | `mascara:'cnpj'` | `11.222.333/0001-81` |
| CPF ou CNPJ | `tipo="cpfCnpj"` | `mascara:'cpfCnpj'` | decide pelo número de dígitos |
| CEP | `tipo="cep"` | `mascara:'cep'` | `28970-000` |
| Telefone | `tipo="telefone"` | `mascara:'telefone'` | `(22) 99999-8888` |

Comportamento padrão:
1. **Dinheiro:** o valor do formulário é `number | null`. Os dígitos entram pelos centavos (digitar `1200` mostra `R$ 12,00`). Apagar tudo devolve `null` (útil para "Sem limite"). Não há valor negativo.
2. **Máscaras:** o valor do formulário são **só os dígitos** (`09387885747`), e a tela mostra formatado. Para guardar o texto formatado use `emitir="formatado"`. Dados antigos já formatados são aceitos na leitura.
3. **Validação:** documentos usam os validadores do inventário (dígitos verificadores de CPF e CNPJ, 8 dígitos de CEP). Campo vazio é válido; para obrigar, some `Validators.required`.
4. **Tamanho do campo:** os dois componentes já trazem o estilo padrão de input, mas aceitam `class` do host para margem.
5. Em tabelas e textos, nunca montar `R$` à mão nem usar `currency` com formato próprio: usar o pipe `moeda`.

Telas que ainda usam os campos antigos (migrar quando forem tocadas, ou em lote a pedido): configurações de busca de imagens, condições comerciais, metas, fiscal, dados da empresa, contatos (lista e detalhe), empresas, CT-e manual, contas a pagar. Telas já migradas: Limites de IA.

## Ações de linha em listagens (REGRA DURA, decidida em 2026-11-19)

Toda ação por linha de tabela (abrir, editar, excluir, aprovar, baixar, vincular...) usa **`<app-btn-icone>`**, igual à lista de Produtos, Séries e Peças. Proibido botão de texto, link de texto, "pílula" colorida ou ícone feito à mão dentro de `#linha` / `#linhaMobile`.

Como fazer:
1. Última coluna com cabeçalho **`Ações`** (`<th class="px-6 py-4 text-right">Ações</th>`) e célula `<td class="px-6 py-4 text-right" (click)="$event.stopPropagation()">` com `<div class="flex justify-end gap-2">` dentro.
2. Um `<app-btn-icone>` por ação, sempre com `titulo` (vira dica e `aria-label`) e ícone Material Symbols.
3. Variantes: `neutro` (padrão), `perigo` (excluir, cancelar, desfazer, rejeitar), `sucesso` (aprovar, confirmar, dar baixa), `primario` (ação principal, abrir, gerar).
4. Navegação: `[link]="['/rota', item.id]"` (renderiza `<a routerLink>` com o mesmo visual). Ação: `(clicar)="metodo(item)"`. Desabilitar: `[desabilitado]="..."`.
5. O handler não pode depender do evento do clique: a célula já impede a propagação. Se precisar de `event`, torne-o opcional.
6. Ícones de uso comum: abrir `visibility`, editar `edit`, excluir `delete`, aprovar `check_circle`, rejeitar `close`, cancelar `cancel`, baixar `download`, vincular `link`.

Exceção única: **dado clicável da própria célula** (link do número do pedido, contador "3 variações", botões de + e − de quantidade). Esses levam o atributo `data-acao-informativa` no elemento, e só valem para dado, nunca para ação.

Trava automática: `npm run verificar:acoes` (roda no CI antes do build) reprova a build se achar `<button>` ou `<a>` dentro de linha de listagem sem esse padrão. Rode antes de commitar qualquer tela com `app-listagem-paginada`.

### Inventário de ícones de ação (atualizar ao criar padrão novo)
Telas já padronizadas em 2026-11-19: Produtos, Séries, Listas escolares, Peças, Briefings, Rotinas, Gerações, Pedidos de compra, Detalhe do pedido de compra, Notas de entrada, Fornecedores, Manifestação de NF-e, Contas a pagar, Sessões de contagem, Importar e revisar imagens, Atendimentos WhatsApp, Limites de IA e Redes sociais.
