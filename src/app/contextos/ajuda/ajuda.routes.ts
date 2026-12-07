import { Routes } from '@angular/router';
import { artigoAjudaGuard } from './ajuda.guard';

export const AJUDA_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/ajuda-lista/ajuda-lista.component').then(m => m.AjudaListaComponent)
  },
  {
    path: ':slug',
    canActivate: [artigoAjudaGuard],
    loadComponent: () =>
      import('./pages/ajuda-artigo/ajuda-artigo.component').then(m => m.AjudaArtigoComponent)
  }
];
