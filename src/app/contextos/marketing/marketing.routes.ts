import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { permissaoGuard } from '../../core/auth/permissao.guard';
import { configuracaoAlteradaGuard } from '../administracao/configuracoes/pages/configuracoes-pagina/configuracao-formulario.base';

const DESTINOS_MARKETING = ['estrategia', 'briefings', 'pecas', 'calendario', 'criar', 'gerente', 'aprovacoes', 'rotinas', 'insights'];

export const MARKETING_ROUTES: Routes = [
  { path: 'gerente', canActivate: [permissaoGuard], data: { permissao: 'marketing_gerente:ler' }, title: 'Gerente de marketing', loadComponent: () => import('./pages/gerente/gerente.component').then(m => m.GerenteMarketingComponent) },
  { path: 'rotinas', canActivate: [permissaoGuard], data: { permissao: 'marketing_rotinas:ler' }, title: 'Rotinas de marketing', loadComponent: () => import('./pages/rotinas/rotinas.component').then(m => m.RotinasMarketingComponent) },
  { path: 'aprovacoes', canActivate: [permissaoGuard], data: { permissao: 'marketing_aprovacoes:ler' }, title: 'Aprovações de marketing', loadComponent: () => import('./pages/aprovacoes/aprovacoes.component').then(m => m.AprovacoesMarketingComponent) },
  { path: 'criar', canActivate: [permissaoGuard], data: { permissao: 'marketing_criar:ler' }, title: 'Criar postagem', loadComponent: () => import('./pages/criar-postagem/criar-postagem.component').then(m => m.CriarPostagemComponent) },
  { path: 'insights', canActivate: [permissaoGuard], data: { permissao: 'marketing_insights:ler' }, title: 'Insights do Instagram', loadComponent: () => import('./pages/insights/insights.component').then(m => m.InsightsMarketingComponent) },
  { path: 'briefings/:id/geracoes', canActivate: [permissaoGuard], data: { permissao: 'marketing_briefings:ler' }, title: 'Gerações de texto', loadComponent: () => import('./pages/geracoes-briefing/geracoes-briefing.component').then(m => m.GeracoesBriefingComponent) },
  { path: 'calendario', canActivate: [permissaoGuard], data: { permissao: 'marketing_calendario:ler' }, title: 'Calendário de marketing', loadComponent: () => import('./pages/calendario/calendario.component').then(m => m.CalendarioMarketingComponent) },
  { path: 'pecas/:id', canActivate: [permissaoGuard], canDeactivate: [configuracaoAlteradaGuard], data: { permissao: 'marketing_pecas:ler' }, title: 'Peça de conteúdo', loadComponent: () => import('./pages/peca-editor/peca-editor.component').then(m => m.PecaEditorComponent) },
  { path: 'pecas', canActivate: [permissaoGuard], data: { permissao: 'marketing_pecas:ler' }, title: 'Peças de conteúdo', loadComponent: () => import('./pages/pecas-lista/pecas-lista.component').then(m => m.PecasListaComponent) },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: () => {
      const auth = inject(AuthService);
      const destino = DESTINOS_MARKETING.find(rota => auth.temPermissao(`marketing_${rota}:ler`));
      return destino ?? '/dashboard';
    }
  },
  {
    path: 'estrategia',
    canActivate: [permissaoGuard],
    canDeactivate: [configuracaoAlteradaGuard],
    data: { permissao: 'marketing_estrategia:ler' },
    title: 'Estratégia editorial',
    loadComponent: () => import('./pages/estrategia-editorial/estrategia-editorial.component').then(m => m.EstrategiaEditorialComponent)
  },
  {
    path: 'briefings',
    canActivate: [permissaoGuard],
    data: { permissao: 'marketing_briefings:ler' },
    title: 'Briefings',
    loadComponent: () => import('./pages/briefings-lista/briefings-lista.component').then(m => m.BriefingsListaComponent)
  }
];
