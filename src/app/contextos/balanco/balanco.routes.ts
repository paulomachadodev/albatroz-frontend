import { Routes } from '@angular/router';
import { permissaoGuard } from '../../core/auth/permissao.guard';

export const BALANCO_ROUTES: Routes = [
  {
    path: '',
    canActivate: [permissaoGuard],
    data: { permissao: 'balanco:ler' },
    loadComponent: () =>
      import('./pages/balanco-dashboard/balanco-dashboard.component').then(m => m.BalancoDashboardComponent)
  },
  {
    path: 'planilha',
    canActivate: [permissaoGuard],
    data: { permissao: 'balanco:criar' },
    loadComponent: () =>
      import('./pages/planilha/contagem-estoque.component').then(m => m.ContagemEstoqueComponent)
  },
  {
    path: 'planilha/revisao',
    canActivate: [permissaoGuard],
    data: { permissao: 'balanco:criar' },
    loadComponent: () =>
      import('./pages/planilha-revisao/contagem-revisao.component').then(m => m.ContagemRevisaoComponent)
  },
  {
    path: 'guiada',
    canActivate: [permissaoGuard],
    data: { permissao: 'balanco:criar' },
    loadComponent: () =>
      import('./pages/guiada-inicio/contagem-guiada-inicio.component').then(m => m.ContagemGuiadaInicioComponent)
  },
  {
    path: 'guiada/:idSessao',
    canActivate: [permissaoGuard],
    data: { permissao: 'balanco:criar' },
    loadComponent: () =>
      import('./pages/guiada-bipagem/contagem-guiada-bipagem.component').then(m => m.ContagemGuiadaBipagemComponent)
  },
  {
    path: 'sessoes',
    canActivate: [permissaoGuard],
    data: { permissao: 'balanco:ler' },
    loadComponent: () =>
      import('./pages/sessoes-lista/contagem-sessoes-lista.component').then(m => m.ContagemSessoesListaComponent)
  }
];
