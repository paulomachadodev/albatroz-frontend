import { Routes } from '@angular/router';
import { permissaoGuard } from '../../../core/auth/permissao.guard';
import { configuracaoAlteradaGuard } from '../configuracoes/pages/configuracoes-pagina/configuracao-formulario.base';

export const DADOS_EMPRESA_ROUTES: Routes = [
  {
    path: '',
    canActivate: [permissaoGuard],
    canDeactivate: [configuracaoAlteradaGuard],
    data: { permissao: 'configuracoes:ler' },
    loadComponent: () =>
      import('./pages/dados-empresa/dados-empresa.component').then(m => m.DadosEmpresaComponent)
  }
];
