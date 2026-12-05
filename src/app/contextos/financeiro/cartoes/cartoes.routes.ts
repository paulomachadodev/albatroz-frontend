import { Routes } from '@angular/router';
import { permissaoGuard } from '../../../core/auth/permissao.guard';

export const CARTOES_ROUTES: Routes = [
  {
    path: '',
    canActivate: [permissaoGuard],
    data: { permissao: 'cartoes:ler' },
    loadComponent: () =>
      import('./cartoes-dashboard/cartoes-dashboard.component').then(m => m.CartoesDashboardComponent)
  },
  {
    path: 'upload',
    canActivate: [permissaoGuard],
    data: { permissao: 'cartoes:ler' },
    loadComponent: () =>
      import('./fatura-upload/fatura-upload.component').then(m => m.FaturaUploadComponent)
  }
];
