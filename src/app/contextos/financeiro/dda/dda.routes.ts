import { Routes } from '@angular/router';
import { permissaoGuard } from '../../../core/auth/permissao.guard';

export const DDA_ROUTES: Routes = [
  {
    path: '',
    canActivate: [permissaoGuard],
    data: { permissao: 'dda:ler' },
    loadComponent: () =>
      import('./pages/dda-lista/dda-lista.component').then(m => m.DdaListaComponent)
  },
  {
    path: ':importacaoId',
    canActivate: [permissaoGuard],
    data: { permissao: 'dda:ler' },
    loadComponent: () =>
      import('./pages/dda-detalhe/dda-detalhe.component').then(m => m.DdaDetalheComponent)
  }
];
