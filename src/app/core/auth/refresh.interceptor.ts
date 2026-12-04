import { HttpInterceptorFn, HttpStatusCode } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { ehForaDoHorario, extrairAviso, guardarAviso } from './fora-do-horario';

export const refreshInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError(err => {
      const isUnauthorized = err.status === HttpStatusCode.Unauthorized;
      const isForbidden = err.status === HttpStatusCode.Forbidden;
      const isAuthUrl = req.url.includes('/autenticacao/');

      if (isAuthUrl) {
        return throwError(() => err);
      }

      if (isForbidden && ehForaDoHorario(err)) {
        if (auth.usuario()) {
          guardarAviso(extrairAviso(err));
          auth.logout();
          router.navigate(['/login']);
        }
        return throwError(() => err);
      }

      if (isForbidden && typeof err.error?.erro === 'string' && err.error.erro.includes('empresa_id')) {
        console.warn('[RefreshInterceptor] 403 Forbidden — empresa_id missing', {
          url: req.url,
          error: err.error?.erro
        });
        auth.logout();
        router.navigate(['/login']);
        return throwError(() => err);
      }

      if (!isUnauthorized) {
        if (isForbidden || err.status === HttpStatusCode.BadRequest) {
          console.warn('[RefreshInterceptor] Non-401 auth error', {
            status: err.status,
            url: req.url,
            error: err.error
          });
        }
        return throwError(() => err);
      }

      return auth.renovar().pipe(
        switchMap(resp => {
          return next(req.clone({
            setHeaders: { Authorization: `Bearer ${resp.accessToken}` }
          }));
        }),
        catchError(refreshErr => {
          if (ehForaDoHorario(refreshErr)) guardarAviso(extrairAviso(refreshErr));
          auth.logout();
          router.navigate(['/login']);
          return throwError(() => refreshErr);
        })
      );
    })
  );
};
