import { Routes } from '@angular/router';
import { permissaoGuard } from '../../../core/auth/permissao.guard';
import { configuracaoAlteradaGuard } from '../configuracoes/pages/configuracoes-pagina/configuracao-formulario.base';

export const PERFIS_ROUTES: Routes = [
  {
    path: '',
    canActivate: [permissaoGuard],
    data: { permissao: 'perfis:ler' },
    loadComponent: () =>
      import('./pages/perfis-lista/perfis-lista.component').then(m => m.PerfisListaComponent)
  },
  {
    path: 'novo',
    canActivate: [permissaoGuard],
    canDeactivate: [configuracaoAlteradaGuard],
    data: { permissao: 'perfis:criar' },
    title: 'Novo perfil',
    loadComponent: () =>
      import('./pages/perfil-editor/perfil-editor.component').then(m => m.PerfilEditorComponent)
  },
  {
    path: ':id',
    canActivate: [permissaoGuard],
    canDeactivate: [configuracaoAlteradaGuard],
    data: { permissao: 'perfis:ler' },
    title: 'Perfil',
    loadComponent: () =>
      import('./pages/perfil-editor/perfil-editor.component').then(m => m.PerfilEditorComponent)
  }
];
