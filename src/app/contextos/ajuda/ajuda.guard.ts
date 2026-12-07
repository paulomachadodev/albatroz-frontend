import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { encontrarArtigo } from './artigos/catalogo-ajuda';

export const artigoAjudaGuard: CanActivateFn = route => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const artigo = encontrarArtigo(route.paramMap.get('slug'));
  return artigo && auth.temPermissao(artigo.permissao) ? true : router.createUrlTree(['/central-ajuda']);
};
