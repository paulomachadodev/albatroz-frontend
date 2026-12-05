import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { dashboardAccessGuard } from './auth.guard';
import { permissaoGuard } from './permissao.guard';
import { AuthService } from './auth.service';

@Component({ template: '' })
class VazioComponent {}

describe('Redirecionamentos de guarda', () => {
  async function destinoDe(permissoes: string[], url: string): Promise<string> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'dashboard', component: VazioComponent, canActivate: [dashboardAccessGuard] },
          { path: 'cadastros/contatos', component: VazioComponent, canActivate: [permissaoGuard], data: { permissao: 'contatos:ler' } },
          { path: 'albia', component: VazioComponent, canActivate: [permissaoGuard], data: { permissao: 'albia:ler' } },
          { path: 'meu-perfil', component: VazioComponent }
        ]),
        {
          provide: AuthService,
          useValue: { temPermissao: (chave: string) => permissoes.includes(chave), podeAcessarDashboard: () => permissoes.includes('dashboard:ler') }
        }
      ]
    });
    await (await RouterTestingHarness.create()).navigateByUrl(url);
    return TestBed.inject(Router).url;
  }

  it('leva ao proprio perfil quem nao ve dashboard nem contatos, sem laco', async () => {
    expect(await destinoDe([], '/albia')).toBe('/meu-perfil');
  });

  it('mantem contatos como destino de quem tem a permissao', async () => {
    expect(await destinoDe(['contatos:ler'], '/dashboard')).toBe('/cadastros/contatos');
  });
});
