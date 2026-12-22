import { Routes } from '@angular/router';
import { permissaoGuard } from '../../../core/auth/permissao.guard';

export const SOLICITACOES_SITE_ROUTES: Routes = [
  {
    path: '',
    canActivate: [permissaoGuard],
    data: { permissao: 'solicitacoes_site:ler' },
    title: 'Solicitações Site',
    loadComponent: () => import('./pages/solicitacoes-site-lista/solicitacoes-site-lista.component').then(m => m.SolicitacoesSiteListaComponent)
  },
  {
    path: ':id',
    canActivate: [permissaoGuard],
    data: { permissao: 'solicitacoes_site:ler' },
    title: 'Solicitação do site',
    loadComponent: () => import('./pages/solicitacao-site-detalhe/solicitacao-site-detalhe.component').then(m => m.SolicitacaoSiteDetalheComponent)
  }
];
