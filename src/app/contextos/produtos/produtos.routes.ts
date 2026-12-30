import { Routes, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { permissaoGuard } from '../../core/auth/permissao.guard';

export const PRODUTOS_ROUTES: Routes = [
  {
    path: '',
    canActivate: [permissaoGuard],
    data: { permissao: 'produtos:ler' },
    loadComponent: () =>
      import('./pages/produtos-lista/produtos-lista.component').then(m => m.ProdutosListaComponent)
  },
  {
    path: 'importar-imagens',
    canActivate: [permissaoGuard],
    data: { permissao: 'produtos_massa:editar' },
    loadComponent: () =>
      import('./pages/produtos-importar-imagens/produtos-importar-imagens.component').then(m => m.ProdutosImportarImagensComponent)
  },
  {
    path: 'revisar-imagens',
    canActivate: [permissaoGuard],
    data: { permissao: 'produtos_massa:ler' },
    loadComponent: () =>
      import('./pages/produtos-revisar-imagens/produtos-revisar-imagens.component').then(m => m.ProdutosRevisarImagensComponent)
  },
  {
    path: 'marcas',
    canActivate: [permissaoGuard],
    data: { permissao: 'marcas:ler' },
    loadComponent: () =>
      import('./pages/marcas-lista/marcas-lista.component').then(m => m.MarcasListaComponent)
  },
  {
    path: 'busca-preco',
    canActivate: [permissaoGuard],
    data: { permissao: 'busca_preco:ler' },
    loadComponent: () =>
      import('./pages/busca-preco/busca-preco.component').then(m => m.BuscaPrecoComponent)
  },
  {
    path: 'diagnostico-seo',
    canActivate: [permissaoGuard, () => inject(AuthService).temPermissao('produtos:ler') || inject(Router).createUrlTree(['/dashboard'])],
    data: { permissao: 'produtos_web:ler' },
    loadComponent: () =>
      import('./pages/diagnostico-seo/diagnostico-seo.component').then(m => m.DiagnosticoSeoComponent)
  },
  {
    path: ':id',
    canActivate: [permissaoGuard],
    data: { permissao: 'produtos:ler' },
    loadComponent: () =>
      import('./pages/produtos-detalhe/produtos-detalhe.component').then(m => m.ProdutosDetalheComponent)
  }
];
