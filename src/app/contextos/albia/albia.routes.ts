import { Routes } from '@angular/router';
import { permissaoGuard } from '../../core/auth/permissao.guard';

export const ALBIA_ROUTES: Routes = [
  {
    path: '',
    canActivate: [permissaoGuard],
    data: { permissao: 'albia:ler' },
    loadComponent: () =>
      import('./pages/chat/chat.component').then(m => m.AlbiaChatComponent)
  }
];
