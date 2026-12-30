# Diagramação de cartões (REGRA DURA)

Decidida pelo usuário em 2026-12-30. Vale para todo cartão do ERP. Ninguém escolhe largura "no olho": usar as tabelas abaixo.

## Cartão de filtro

```html
<div filtros class="space-y-4">
  <div class="grade-filtros">
    <div class="col-span-2 sm:col-span-4">...Buscar...</div>
    <div class="sm:col-span-2">...campo...</div>
  </div>
</div>

<div filtrosBotoes class="flex justify-end gap-2 mt-4">
  ...Filtrar (primário) e Limpar...
</div>
```

1. O contêiner é `grade-filtros` (`src/styles.scss`): 2 colunas no celular, 6 na tela média, 12 no desktop.
2. Toda linha fecha a grade nas três larguras. Sem buraco.
3. Ordem: busca; situação e classificação; marca; fornecedor; categoria.
4. Todo campo tem `label` `text-xs font-semibold text-slate-500` e o controle com `mt-1`, inclusive `app-select-busca`, `app-select-multi` e `app-select-categoria-multi`.
5. Botões só em `filtrosBotoes`, à direita. Nunca dentro da grade.
6. Campo condicional (`@if`) vai no fim, em linha própria que fecha a grade sozinha (1 campo: `col-span-2 sm:col-span-6 lg:col-span-12`; 2 campos: `sm:col-span-3 lg:col-span-6` cada).
7. Multisseleção usa `app-select-multi` (mostra chips). Escolha única continua `select` ou `app-select-busca`.

### Larguras com busca (colunas do desktop / tela média / celular)

| Campos (com a busca) | Desktop (12) | Média (6) | Celular (2) |
|---|---|---|---|
| 1 | 12 | 6 | 2 |
| 2 | 8, 4 | 4, 2 | 2, 2 |
| 3 | 6, 3, 3 | 6, 3, 3 | 2, 1, 1 |
| 4 | 6, 2, 2, 2 | 6, 2, 2, 2 | 2, 1, 1, 2 |
| 5 | 4, 2, 2, 2, 2 | 4, 2, 2, 2, 2 | 2, 1, 1, 1, 1 |
| 6 | 6, 3, 3 / 4, 4, 4 | 6, 3, 3, 2, 2, 2 | 2, 1, 1, 1, 1, 2 |
| 7 ou mais | 4, 2, 2, 2, 2 e o resto pela tabela sem busca | 4, depois 2 até fechar | 2, depois 1 (o último 2 se sobrar) |

### Larguras sem busca

| Campos | Desktop (12) | Média (6) | Celular (2) |
|---|---|---|---|
| 1 | 12 | 6 | 2 |
| 2 | 6, 6 | 3, 3 | 1, 1 |
| 3 | 4, 4, 4 | 2, 2, 2 | 1, 1, 2 |
| 4 | 3, 3, 3, 3 | 3, 3, 3, 3 | 1, 1, 1, 1 |
| 5 | 2, 2, 2, 3, 3 | 2, 2, 2, 3, 3 | 1, 1, 1, 1, 2 |
| 6 | 2 x 6 | 2 x 6 | 1 x 6 |
| 7 ou mais | linhas de 6 campos de 2; a última linha pela tabela acima | linhas que fechem 6 | 1, depois 2 se sobrar um |

Exemplo vivo: listagem de Produtos (11 campos: Buscar 4 e dez campos de 2).

`npm run verificar:filtros` (roda no CI) reprova grade com linha incompleta, cartão de filtro sem `grade-filtros`, botão dentro do filtro e `p-multiSelect` direto.

## Demais cartões

| Item | Regra |
|---|---|
| Cartão de conteúdo (formulário, detalhe, resumo, configuração) | `bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4` (`space-y-6` entre blocos) |
| Indicador (rótulo e número) e item de lista | mesmo cartão com `p-4` |
| Título do cartão | `h2` `text-base font-bold`, primeiro elemento do cartão |
| Espaço entre cartões | `space-y-6` ou `space-y-8` no contêiner; `gap-4` entre indicadores, `gap-6` entre cartões de conteúdo |
| Cartão dentro de cartão | proibido |
| Grade de indicadores | a última linha fecha em toda largura: o último cartão recebe `col-span-*` |
| Grade de formulário | campos curtos em até 2 colunas; campo longo ou que sobra sozinho na linha ocupa a linha inteira |
| Canto | `rounded-xl` (`rounded-2xl` só em modal e página pública) |

Exceções: estado vazio grande (`p-12`), telas operacionais de celular (`mobile-operacional.md`) e páginas públicas.
