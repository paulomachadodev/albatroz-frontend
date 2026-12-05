import { Routes } from '@angular/router';
import { permissaoGuard } from '../../core/auth/permissao.guard';

export const VENDAS_ROUTES: Routes = [
  {
    path: 'por-forma-pagamento',
    canActivate: [permissaoGuard],
    data: { permissao: 'vendas:ler' },
    loadComponent: () =>
      import('./pages/vendas-por-forma-pagamento/vendas-por-forma-pagamento.component').then(m => m.VendasPorFormaPagamentoComponent)
  },
  {
    path: 'relatorio-produtos',
    canActivate: [permissaoGuard],
    data: { permissao: 'vendas:ler' },
    loadComponent: () =>
      import('./pages/relatorio-vendas-produtos/relatorio-vendas-produtos.component').then(m => m.RelatorioVendasProdutosComponent)
  }
];
