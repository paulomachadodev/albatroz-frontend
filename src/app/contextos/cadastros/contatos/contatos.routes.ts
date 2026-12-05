import { Routes } from '@angular/router';
import { permissaoGuard } from '../../../core/auth/permissao.guard';

export const CONTATOS_ROUTES: Routes = [
  {
    path: '',
    canActivate: [permissaoGuard],
    data: { permissao: 'contatos:ler' },
    loadComponent: () =>
      import('./pages/contatos-lista/contatos-lista.component').then(m => m.ContatosListaComponent)
  },
  {
    path: ':id',
    canActivate: [permissaoGuard],
    data: { permissao: 'contatos:ler' },
    loadComponent: () =>
      import('./pages/contatos-detalhe/contatos-detalhe.component').then(m => m.ContatosDetalheComponent)
  }
];
