import { Routes } from '@angular/router';
import { permissaoGuard } from '../../../core/auth/permissao.guard';

export const CONTAS_PAGAR_ROUTES: Routes = [
  {
    path: '',
    canActivate: [permissaoGuard],
    data: { permissao: 'contas_pagar:ler' },
    loadComponent: () =>
      import('./pages/contas-pagar-lista/contas-pagar-lista.component').then(m => m.ContasPagarListaComponent)
  }
];
