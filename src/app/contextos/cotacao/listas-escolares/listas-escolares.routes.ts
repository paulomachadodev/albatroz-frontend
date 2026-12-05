import { Routes } from '@angular/router';
import { permissaoGuard } from '../../../core/auth/permissao.guard';

export const LISTAS_ESCOLARES_ROUTES: Routes = [
  {
    path: '',
    canActivate: [permissaoGuard],
    data: { permissao: 'cotacoes:ler' },
    loadComponent: () =>
      import('./pages/listas-lista/listas-lista.component').then(m => m.ListasListaComponent)
  },
  {
    path: ':id',
    canActivate: [permissaoGuard],
    data: { permissao: 'cotacoes:ler' },
    loadComponent: () =>
      import('./pages/lista-detalhe/lista-detalhe.component').then(m => m.ListaDetalheComponent)
  }
];
