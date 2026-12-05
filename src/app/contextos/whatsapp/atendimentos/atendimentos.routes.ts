import { Routes } from '@angular/router';
import { permissaoGuard } from '../../../core/auth/permissao.guard';

export const ATENDIMENTOS_ROUTES: Routes = [
  {
    path: '',
    canActivate: [permissaoGuard],
    data: { permissao: 'atendimento:ler' },
    loadComponent: () =>
      import('./pages/atendimentos-dashboard/atendimentos-dashboard.component').then(m => m.AtendimentosDashboardComponent)
  }
];
