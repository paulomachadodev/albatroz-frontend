import { Routes } from '@angular/router';
import { permissaoGuard } from '../../core/auth/permissao.guard';

export const COMPRAS_ROUTES: Routes = [
  {
    path: '',
    canActivate: [permissaoGuard],
    data: { permissao: 'compras_relatorio:ler' },
    loadComponent: () =>
      import('./pages/compras-lista/compras-lista.component').then(m => m.ComprasListaComponent)
  },
  {
    path: 'pedidos',
    canActivate: [permissaoGuard],
    data: { permissao: 'compras_pedidos:ler' },
    loadComponent: () =>
      import('./pages/pedidos-compra-lista/pedidos-compra-lista.component').then(m => m.PedidosCompraListaComponent)
  },
  {
    path: 'pedidos/:id',
    canActivate: [permissaoGuard],
    data: { permissao: 'compras_pedidos:ler' },
    loadComponent: () =>
      import('./pages/pedido-compra-detalhe/pedido-compra-detalhe.component').then(m => m.PedidoCompraDetalheComponent)
  },
  {
    path: 'fornecedores',
    canActivate: [permissaoGuard],
    data: { permissao: 'compras_fornecedores:ler' },
    loadComponent: () =>
      import('./pages/fornecedores-painel/fornecedores-painel.component').then(m => m.FornecedoresPainelComponent)
  },
  {
    path: 'notas-entrada',
    canActivate: [permissaoGuard],
    data: { permissao: 'compras_notas:ler' },
    loadComponent: () =>
      import('./pages/notas-entrada-lista/notas-entrada-lista.component').then(m => m.NotasEntradaListaComponent)
  },
  {
    path: 'notas-entrada/:id',
    canActivate: [permissaoGuard],
    data: { permissao: 'compras_notas:ler' },
    loadComponent: () =>
      import('./pages/nota-entrada-detalhe/nota-entrada-detalhe.component').then(m => m.NotaEntradaDetalheComponent)
  },
  {
    path: 'notas-entrada/:id/conferencia',
    canActivate: [permissaoGuard],
    data: { permissao: 'compras_notas:ler' },
    loadComponent: () =>
      import('./pages/nota-entrada-conferencia/nota-entrada-conferencia.component').then(m => m.NotaEntradaConferenciaComponent)
  },
  {
    path: 'ctes',
    canActivate: [permissaoGuard],
    data: { permissao: 'compras_ctes:ler' },
    loadComponent: () =>
      import('./pages/ctes-lista/ctes-lista.component').then(m => m.CtesListaComponent)
  },
  {
    path: 'ctes/:id',
    canActivate: [permissaoGuard],
    data: { permissao: 'compras_ctes:ler' },
    loadComponent: () =>
      import('./pages/cte-detalhe/cte-detalhe.component').then(m => m.CteDetalheComponent)
  },
  {
    path: 'manifestacao',
    canActivate: [permissaoGuard],
    data: { permissao: 'compras_manifestacao:ler' },
    loadComponent: () =>
      import('./pages/manifestacao-nfe/manifestacao-nfe.component').then(m => m.ManifestacaoNfeComponent)
  }
];
