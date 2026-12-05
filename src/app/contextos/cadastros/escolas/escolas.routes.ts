import { Routes } from '@angular/router';
import { permissaoGuard } from '../../../core/auth/permissao.guard';

export const ESCOLAS_ROUTES: Routes = [
  {
    path: '',
    canActivate: [permissaoGuard],
    data: { permissao: 'escolas:ler' },
    loadComponent: () =>
      import('./pages/escolas-lista/escolas-lista.component').then(m => m.EscolasListaComponent)
  }
];
