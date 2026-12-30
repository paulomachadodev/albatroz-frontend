# Asavix — inventário inicial de telas

Figma: https://www.figma.com/design/yF3vBrhUgKmMI5CtgW1cwf

Levantamento estático em 2026-12-04 a partir das rotas Angular e seus componentes. Não inclui automaticamente abas, modais, drawers, estados, permissões ou componentes não roteados. Cada item precisa de inspeção funcional e visual antes de ser considerado mapeado por completo. Redirecionamentos não são telas. A presença da rota não comprova que todas as funcionalidades estão concluídas.

| Rota | Componente | Figma |
|---|---|---|
| `/` | `src/app/contextos/landing/pages/landing/landing.component.ts` | Pendente |
| `/central-ajuda` | `src/app/contextos/ajuda/pages/ajuda-lista/ajuda-lista.component.ts` | [Proposta](https://www.figma.com/design/yF3vBrhUgKmMI5CtgW1cwf?node-id=48-38) |
| `/central-ajuda/:slug` | `src/app/contextos/ajuda/pages/ajuda-artigo/ajuda-artigo.component.ts` | [Desktop](https://www.figma.com/design/yF3vBrhUgKmMI5CtgW1cwf?node-id=48-48) e [celular](https://www.figma.com/design/yF3vBrhUgKmMI5CtgW1cwf?node-id=48-82) |
| `/albia` | `src/app/contextos/albia/pages/chat/chat.component.ts` | Pendente |
| `/ativar-conta` | `src/app/contextos/autenticacao/redefinir-senha/redefinir-senha.component.ts` | Pendente |
| `/balanco` | `src/app/contextos/balanco/pages/balanco-dashboard/balanco-dashboard.component.ts` | Pendente |
| `/balanco/guiada` | `src/app/contextos/balanco/pages/guiada-inicio/contagem-guiada-inicio.component.ts` | Pendente |
| `/balanco/guiada/:idSessao` | `src/app/contextos/balanco/pages/guiada-bipagem/contagem-guiada-bipagem.component.ts` | Pendente |
| `/balanco/planilha` | `src/app/contextos/balanco/pages/planilha/contagem-estoque.component.ts` | Pendente |
| `/balanco/planilha/revisao` | `src/app/contextos/balanco/pages/planilha-revisao/contagem-revisao.component.ts` | Pendente |
| `/balanco/sessoes` | `src/app/contextos/balanco/pages/sessoes-lista/contagem-sessoes-lista.component.ts` | Pendente |
| `/cadastros/contatos` | `src/app/contextos/cadastros/contatos/pages/contatos-lista/contatos-lista.component.ts` | Pendente |
| `/cadastros/contatos/:id` | `src/app/contextos/cadastros/contatos/pages/contatos-detalhe/contatos-detalhe.component.ts` | Pendente |
| `/cadastros/escolas` | `src/app/contextos/cadastros/escolas/pages/escolas-lista/escolas-lista.component.ts` | Pendente |
| `/compras` | `src/app/contextos/compras/pages/compras-lista/compras-lista.component.ts` | Pendente |
| `/compras/ctes` | `src/app/contextos/compras/pages/ctes-lista/ctes-lista.component.ts` | Pendente |
| `/compras/ctes/:id` | `src/app/contextos/compras/pages/cte-detalhe/cte-detalhe.component.ts` | Pendente |
| `/compras/fornecedores` | `src/app/contextos/compras/pages/fornecedores-painel/fornecedores-painel.component.ts` | Pendente |
| `/compras/manifestacao` | `src/app/contextos/compras/pages/manifestacao-nfe/manifestacao-nfe.component.ts` | Pendente |
| `/compras/notas-entrada` | `src/app/contextos/compras/pages/notas-entrada-lista/notas-entrada-lista.component.ts` | Pendente |
| `/compras/notas-entrada/:id` | `src/app/contextos/compras/pages/nota-entrada-detalhe/nota-entrada-detalhe.component.ts` | Pendente |
| `/compras/notas-entrada/:id/conferencia` | `src/app/contextos/compras/pages/nota-entrada-conferencia/nota-entrada-conferencia.component.ts` | Pendente |
| `/compras/pedidos` | `src/app/contextos/compras/pages/pedidos-compra-lista/pedidos-compra-lista.component.ts` | Pendente |
| `/compras/pedidos/:id` | `src/app/contextos/compras/pages/pedido-compra-detalhe/pedido-compra-detalhe.component.ts` | Pendente |
| `/configuracoes` | `src/app/contextos/administracao/configuracoes/pages/configuracoes-pagina/configuracoes-pagina.component.ts` | Pendente |
| `/configuracoes/agente-atendimento` | `src/app/contextos/administracao/configuracoes/pages/configuracoes-pagina/agente-atendimento.component.ts` | Pendente |
| `/configuracoes/alertas-sincronizacao` | `src/app/contextos/administracao/configuracoes/pages/configuracoes-pagina/tiny-etl-configuracao.component.ts` | Pendente |
| `/configuracoes/banco-imagens` | `src/app/contextos/administracao/configuracoes/pages/configuracoes-pagina/banco-imagens-configuracao.component.ts` | Pendente |
| `/configuracoes/catalogos` | `src/app/contextos/administracao/configuracoes/pages/configuracoes-pagina/integracoes-configuracao.component.ts` | Pendente |
| `/configuracoes/condicoes-comerciais` | `src/app/contextos/administracao/configuracoes/pages/configuracoes-pagina/condicoes-comerciais-configuracao.component.ts` | Pendente |
| `/configuracoes/dados-empresa` | `src/app/contextos/administracao/dados-empresa/pages/dados-empresa/dados-empresa.component.ts` | Pendente |
| `/configuracoes/email` | `src/app/contextos/administracao/configuracoes/pages/configuracoes-pagina/email-configuracao.component.ts` | Pendente |
| `/configuracoes/horario-funcionamento` | `src/app/contextos/administracao/configuracoes/pages/configuracoes-pagina/horario-funcionamento-configuracao.component.ts` | Pendente |
| `/configuracoes/estoque` | `src/app/contextos/administracao/configuracoes/pages/configuracoes-pagina/estoque-configuracao.component.ts` | Pendente |
| `/configuracoes/fiscal` | `src/app/contextos/administracao/configuracoes/pages/configuracoes-pagina/fiscal-configuracao.component.ts` | Pendente |
| `/configuracoes/ia` | `src/app/contextos/administracao/configuracoes/pages/configuracoes-pagina/ia-configuracao.component.ts` | Pendente |
| `/configuracoes/ia/consumo` | `src/app/contextos/administracao/configuracoes/pages/configuracoes-pagina/ia-consumo.component.ts` | Pendente |
| `/configuracoes/ia/limites` | `src/app/contextos/administracao/configuracoes/pages/configuracoes-pagina/ia-limites.component.ts` | Pendente |
| `/configuracoes/ia/validacoes` | `src/app/contextos/administracao/configuracoes/pages/configuracoes-pagina/ia-validacoes.component.ts` | Pendente |
| `/configuracoes/identidade-marca` | `src/app/contextos/administracao/configuracoes/pages/configuracoes-pagina/identidade-marca.component.ts` | Pendente |
| `/configuracoes/listas-preco` | `src/app/contextos/administracao/configuracoes/pages/configuracoes-pagina/venda-configuracao.component.ts` | Pendente |
| `/configuracoes/mercado-livre` | `src/app/contextos/administracao/configuracoes/pages/configuracoes-pagina/mercado-livre-configuracao.component.ts` | Pendente |
| `/configuracoes/meta` | `src/app/contextos/administracao/configuracoes/pages/configuracoes-pagina/integracao-meta-configuracao.component.ts` | Pendente |
| `/configuracoes/metas` | `src/app/contextos/administracao/configuracoes/pages/configuracoes-pagina/metas-configuracao.component.ts` | Pendente |
| `/configuracoes/redes-sociais` | `src/app/contextos/administracao/configuracoes/pages/configuracoes-pagina/perfis-sociais.component.ts` | Pendente |
| `/configuracoes/waha` | `src/app/contextos/administracao/configuracoes/pages/configuracoes-pagina/waha-configuracao.component.ts` | Pendente |
| `/configuracoes/whatsapp-meta` | `src/app/contextos/administracao/configuracoes/pages/configuracoes-pagina/whatsapp-meta-configuracao.component.ts` | Pendente |
| `/cotacoes/listas-escolares` | `src/app/contextos/cotacao/listas-escolares/pages/listas-lista/listas-lista.component.ts` | Pendente |
| `/cotacoes/listas-escolares/:id` | `src/app/contextos/cotacao/listas-escolares/pages/lista-detalhe/lista-detalhe.component.ts` | Pendente |
| `/dashboard` | `src/app/contextos/dashboard/inicio.component.ts` | Tela inteira pendente. Em 2026-12-22 os cards de faturamento, pedidos e ticket médio ganharam seletor de período (Hoje, Semana, Mês, Ano) e comparação com o mesmo período do ano passado, implementados no design atual sem desenho no Figma: reconciliar. Redesenho Asavix do dashboard a planejar junto com a troca do design do sistema |
| `/esqueci-senha` | `src/app/contextos/autenticacao/esqueci-senha/esqueci-senha.component.ts` | Pendente |
| `/estoque` | `src/app/contextos/estoque/pages/estoque-dashboard/estoque-dashboard.component.ts` | Pendente |
| `/estoque/aging/:faixa` | `src/app/contextos/estoque/pages/estoque-listagem/estoque-listagem.component.ts` | Pendente |
| `/estoque/candidatos-inativacao` | `src/app/contextos/estoque/pages/estoque-listagem/estoque-listagem.component.ts` | Pendente |
| `/estoque/candidatos-parar-comprar` | `src/app/contextos/estoque/pages/estoque-listagem/estoque-listagem.component.ts` | Pendente |
| `/estoque/criticos` | `src/app/contextos/estoque/pages/estoque-listagem/estoque-listagem.component.ts` | Pendente |
| `/estoque/em-ruptura` | `src/app/contextos/estoque/pages/estoque-listagem/estoque-listagem.component.ts` | Pendente |
| `/estoque/sem-giro` | `src/app/contextos/estoque/pages/estoque-listagem/estoque-listagem.component.ts` | Pendente |
| `/financeiro/cartoes` | `src/app/contextos/financeiro/cartoes/cartoes-dashboard/cartoes-dashboard.component.ts` | Pendente |
| `/financeiro/cartoes/upload` | `src/app/contextos/financeiro/cartoes/fatura-upload/fatura-upload.component.ts` | Pendente |
| `/financeiro/contas-pagar` | `src/app/contextos/financeiro/contas-pagar/pages/contas-pagar-lista/contas-pagar-lista.component.ts` | Pendente |
| `/financeiro/dda` | `src/app/contextos/financeiro/dda/pages/dda-lista/dda-lista.component.ts` | Pendente |
| `/financeiro/dda/:importacaoId` | `src/app/contextos/financeiro/dda/pages/dda-detalhe/dda-detalhe.component.ts` | Pendente |
| `/fiscal/naturezas-operacao` | `src/app/contextos/fiscal/naturezas-operacao/pages/naturezas-lista/naturezas-lista.component.ts` | Pendente |
| `/fiscal/naturezas-operacao/:id` | `src/app/contextos/fiscal/naturezas-operacao/pages/natureza-editor/natureza-editor.component.ts` | Pendente |
| `/fiscal/naturezas-operacao/nova` | `src/app/contextos/fiscal/naturezas-operacao/pages/natureza-editor/natureza-editor.component.ts` | Pendente |
| `/integracoes/tiny` | `src/app/contextos/etl/pages/etl-visao-geral-page/etl-visao-geral-page.component.ts` | Pendente |
| `/integracoes/tiny/:entidade` | `src/app/contextos/etl/pages/etl-contexto-page/etl-contexto-page.component.ts` | Pendente |
| `/login` | `src/app/contextos/autenticacao/login/login.component.ts` | Pendente |
| `/marketing/aprovacoes` | `src/app/contextos/marketing/pages/aprovacoes/aprovacoes.component.ts` | Pendente |
| `/marketing/briefings` | `src/app/contextos/marketing/pages/briefings-lista/briefings-lista.component.ts` | Pendente |
| `/marketing/briefings/:id/geracoes` | `src/app/contextos/marketing/pages/geracoes-briefing/geracoes-briefing.component.ts` | Pendente |
| `/marketing/calendario` | `src/app/contextos/marketing/pages/calendario/calendario.component.ts` | Pendente |
| `/marketing/criar` | `src/app/contextos/marketing/pages/criar-postagem/criar-postagem.component.ts` | Pendente |
| `/marketing/estrategia` | `src/app/contextos/marketing/pages/estrategia-editorial/estrategia-editorial.component.ts` | Pendente |
| `/marketing/gerente` | `src/app/contextos/marketing/pages/gerente/gerente.component.ts` | Pendente |
| `/marketing/insights` | `src/app/contextos/marketing/pages/insights/insights.component.ts` | Pendente |
| `/marketing/pecas` | `src/app/contextos/marketing/pages/pecas-lista/pecas-lista.component.ts` | Pendente |
| `/marketing/pecas/:id` | `src/app/contextos/marketing/pages/peca-editor/peca-editor.component.ts` | Pendente |
| `/marketing/redes-sociais/retorno` | `src/app/contextos/administracao/configuracoes/pages/configuracoes-pagina/retorno-redes-sociais.component.ts` | Pendente |
| `/marketing/rotinas` | `src/app/contextos/marketing/pages/rotinas/rotinas.component.ts` | Pendente |
| `/meu-perfil` | `src/app/contextos/administracao/meu-perfil/pages/meu-perfil-pagina/meu-perfil-pagina.component.ts` | Pendente |
| `/perfis` | `src/app/contextos/administracao/perfis/pages/perfis-lista/perfis-lista.component.ts` | Pendente |
| `/perfis/:id` | `src/app/contextos/administracao/perfis/pages/perfil-editor/perfil-editor.component.ts` | Pendente |
| `/perfis/novo` | `src/app/contextos/administracao/perfis/pages/perfil-editor/perfil-editor.component.ts` | Pendente |
| `/produtos` | `src/app/contextos/produtos/pages/produtos-lista/produtos-lista.component.ts` | [Prot?tipo piloto](https://www.figma.com/design/yF3vBrhUgKmMI5CtgW1cwf?node-id=10-5). Filtro Categoria (multiseleção) de 2026-12-29 implementado com o componente existente, sem desenho no Figma: reconciliar. Em 2026-12-30 o cartão de filtros passou para 12 colunas, com nova ordem, Curva em multiseleção e sem o filtro Canal da publicação, também sem desenho no Figma |
| `/produtos/:id` | `src/app/contextos/produtos/pages/produtos-detalhe/produtos-detalhe.component.ts` | Pendente (inclui a aba Histórico, criada em 2026-12-05 sem desenho no Figma, e a atualização automática do enriquecimento na aba Web, de 2026-12-07: campos preenchidos sozinhos e aviso "Enriquecimento por IA concluído.", sem mudança de layout; Figma pendente) |
| `/produtos/diagnostico-seo` | `src/app/contextos/produtos/pages/diagnostico-seo/diagnostico-seo.component.ts` | Pendente: proposta local baseada nos padrões de [Produtos](https://www.figma.com/design/yF3vBrhUgKmMI5CtgW1cwf?node-id=10-5); homologar o diagnóstico no Figma antes de publicar. |
| `/produtos/busca-preco` | `src/app/contextos/produtos/pages/busca-preco/busca-preco.component.ts` | Pendente |
| `/produtos/importar-imagens` | `src/app/contextos/produtos/pages/produtos-importar-imagens/produtos-importar-imagens.component.ts` | Pendente (inclui a miniatura de cada foto, a foto grande em janela e a união das colunas Arquivo e Índice, de 2026-12-08, implementadas sem desenho no Figma, e o estado de importação interrompida, com o contador e a gaveta A conferir, do mesmo dia: reconciliar) |
| `/produtos/marcas` | `src/app/contextos/produtos/pages/marcas-lista/marcas-lista.component.ts` | Pendente |
| `/produtos/revisar-imagens` | `src/app/contextos/produtos/pages/produtos-revisar-imagens/produtos-revisar-imagens.component.ts` | Pendente |
| `/redefinir-senha` | `src/app/contextos/autenticacao/redefinir-senha/redefinir-senha.component.ts` | Pendente |
| `/usuarios` | `src/app/contextos/administracao/usuarios/pages/usuarios-lista/usuarios-lista.component.ts` | Pendente |
| `/vendas/por-forma-pagamento` | `src/app/contextos/vendas/pages/vendas-por-forma-pagamento/vendas-por-forma-pagamento.component.ts` | Pendente |
| `/vendas/relatorio-produtos` | `src/app/contextos/vendas/pages/relatorio-vendas-produtos/relatorio-vendas-produtos.component.ts` | Pendente |
| `/whatsapp/atendimentos` | `src/app/contextos/whatsapp/atendimentos/pages/atendimentos-dashboard/atendimentos-dashboard.component.ts` | Tela inteira pendente. Só o [botão Ajuda no cabeçalho](https://www.figma.com/design/yF3vBrhUgKmMI5CtgW1cwf?node-id=48-96) foi desenhado; opção e selo "Só arquivo" anotados no mesmo quadro. Ajuste de layout de 2026-12-07 (filtro no padrão de Produtos, gráficos do dashboard, Início/Fim em uma coluna, selos curtos, lista no celular, listagem sem rolagem lateral) implementado sem desenho no Figma: reconciliar |

## Padrão de filtros e chips (2026-12-30)

Todos os cartões de filtro passaram para a grade de 12 colunas e todo campo de multisseleção passou a mostrar chips (`app-select-multi`), conforme `.claude/standards/angular/diagramacao-de-cartoes.md`. Implementado sem desenho no Figma: reconciliar as telas com filtro.

## Protótipo piloto: produtos

Página `/produtos` prototipada em desktop (1440 × 1000), tablet (820 × 1000) e celular (390 × 844). Inclui marca vetorial Asavix, espaço da empresa, foto ilustrativa no perfil, fotos de catálogo, busca e filtros, seleção, ações em massa, remoção de fotos por linha e leitor de código de barras no mobile. Produtos, workspace e avatar são demonstrativos; substituir o avatar pela foto real do cliente antes de usar como referência final. Próximos passos: desenhar estados vazio/carregando/erro, detalhe do produto e revisar interações antes de implementar.

## Piloto: Ajuda

Proposta em 2026-12-07 para lista com busca, artigo passo a passo (desktop e celular), botão Ajuda no cabeçalho da tela e [estados](https://www.figma.com/design/yF3vBrhUgKmMI5CtgW1cwf?node-id=48-101). Os quadros ficam abaixo do protótipo de produtos, na página 02, porque o plano atual do Figma permite só 3 páginas.

## Cobertura pendente

- Inspecionar abas, formulários, modais, drawers, permissões e estados de cada tela.
- Projetar e validar os fluxos no Figma; registrar links e mudanças aqui.
- Comparar o inventário com rotas e telas novas antes de iniciar alterações de interface.
