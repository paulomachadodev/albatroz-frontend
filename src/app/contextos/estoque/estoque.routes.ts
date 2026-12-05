import { Routes } from '@angular/router';
import { permissaoGuard } from '../../core/auth/permissao.guard';

export const ESTOQUE_ROUTES: Routes = [
  {
    path: '',
    canActivate: [permissaoGuard],
    data: { permissao: 'painel_estoque:ler' },
    loadComponent: () =>
      import('./pages/estoque-dashboard/estoque-dashboard.component').then(m => m.EstoqueDashboardComponent)
  },
  {
    path: 'sem-giro',
    canActivate: [permissaoGuard],
    data: { categoria: 'sem-giro', permissao: 'painel_estoque:ler' },
    loadComponent: () =>
      import('./pages/estoque-listagem/estoque-listagem.component').then(m => m.EstoqueListagemComponent)
  },
  {
    path: 'candidatos-parar-comprar',
    canActivate: [permissaoGuard],
    data: { categoria: 'candidatos-parar-comprar', permissao: 'painel_estoque:ler' },
    loadComponent: () =>
      import('./pages/estoque-listagem/estoque-listagem.component').then(m => m.EstoqueListagemComponent)
  },
  {
    path: 'candidatos-inativacao',
    canActivate: [permissaoGuard],
    data: { categoria: 'candidatos-inativacao', permissao: 'painel_estoque:ler' },
    loadComponent: () =>
      import('./pages/estoque-listagem/estoque-listagem.component').then(m => m.EstoqueListagemComponent)
  },
  {
    path: 'criticos',
    canActivate: [permissaoGuard],
    data: { categoria: 'criticos', permissao: 'painel_estoque:ler' },
    loadComponent: () =>
      import('./pages/estoque-listagem/estoque-listagem.component').then(m => m.EstoqueListagemComponent)
  },
  {
    path: 'em-ruptura',
    canActivate: [permissaoGuard],
    data: { categoria: 'em-ruptura', permissao: 'painel_estoque:ler' },
    loadComponent: () =>
      import('./pages/estoque-listagem/estoque-listagem.component').then(m => m.EstoqueListagemComponent)
  },
  {
    path: 'aging/:faixa',
    canActivate: [permissaoGuard],
    data: { categoria: 'aging', permissao: 'painel_estoque:ler' },
    loadComponent: () =>
      import('./pages/estoque-listagem/estoque-listagem.component').then(m => m.EstoqueListagemComponent)
  }
];
