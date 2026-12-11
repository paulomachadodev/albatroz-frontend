import { Routes } from '@angular/router';
import { permissaoGuard } from '../../core/auth/permissao.guard';

export const RESPOSTAS_SOCIAIS_ROUTES: Routes = [
  {
    path: '',
    canActivate: [permissaoGuard],
    data: { permissao: 'respostas_sociais:ler' },
    title: 'Respostas nas redes sociais',
    loadComponent: () => import('./pages/fila-respostas/fila-respostas.component').then(m => m.FilaRespostasComponent)
  }
];
