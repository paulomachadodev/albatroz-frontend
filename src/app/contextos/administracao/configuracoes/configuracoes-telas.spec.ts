import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { EmpresaFlagsService } from '../../../core/empresa/empresa-flags.service';
import { ApiService } from '../../../core/http/api.service';
import { CONFIGURACOES_ROUTES } from './configuracoes.routes';
import { ConfiguracoesPaginaComponent } from './pages/configuracoes-pagina/configuracoes-pagina.component';
import { EmailConfiguracaoComponent } from './pages/configuracoes-pagina/email-configuracao.component';
import { FiscalConfiguracaoComponent } from './pages/configuracoes-pagina/fiscal-configuracao.component';

describe('Telas de Configurações sem cobertura própria', () => {
  let api: { get: jasmine.Spy; put: jasmine.Spy; post: jasmine.Spy; delete: jasmine.Spy };

  beforeEach(() => {
    api = {
      get: jasmine.createSpy('get').and.callFake((url: string) => of({ sucesso: true, dados: /configuracoes$/.test(url) ? [] : url.includes('banco-imagens') ? { habilitado: true, configurado: false, versao: 'v1', marcador: null, validadoEm: null } : null })),
      put: jasmine.createSpy('put').and.returnValue(of({ dados: null })),
      post: jasmine.createSpy('post').and.returnValue(of({ dados: null })),
      delete: jasmine.createSpy('delete').and.returnValue(of({ dados: null }))
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'configuracoes', children: CONFIGURACOES_ROUTES }, { path: 'dashboard', component: ConfiguracoesPaginaComponent }]),
        { provide: AuthService, useValue: { usuario: signal({ id: 1 }), temPermissao: () => true, empresaIdAtual: () => 1 } },
        { provide: EmpresaFlagsService, useValue: { carregar: () => undefined, tinyAtivo: () => true } },
        { provide: ApiService, useValue: api }
      ]
    });
  });

  for (const [rota, titulo] of [['banco-imagens', 'Banco de imagens'], ['identidade-marca', 'Identidade da marca'], ['meta', 'Integração Meta']]) {
    it(`renderiza ${titulo} dentro do padrão de página`, async () => {
      const harness = await RouterTestingHarness.create(`/configuracoes/${rota}`);
      harness.detectChanges();
      const raiz = harness.routeNativeElement as HTMLElement;
      expect(raiz.textContent).toContain(titulo);
      expect(raiz.querySelector('.bg-background-light')).not.toBeNull();
      expect(raiz.querySelector('[class*="bg-blue-"]')).toBeNull();
    });
  }

  it('mostra o interruptor SSL do e-mail como p-toggleswitch e grava o valor escolhido', async () => {
    const harness = await RouterTestingHarness.create();
    const pagina = await harness.navigateByUrl('/configuracoes/email', EmailConfiguracaoComponent);
    await harness.fixture.whenStable();
    harness.detectChanges();
    const raiz = harness.routeNativeElement as HTMLElement;
    expect(raiz.querySelector('p-toggleswitch')).not.toBeNull();
    expect(raiz.querySelector('input[type="checkbox"]#smtp-ssl')).not.toBeNull();
    expect(pagina.smtpSsl).toBeTrue();
    raiz.querySelector<HTMLElement>('p-toggleswitch')?.click();
    harness.detectChanges();
    expect(pagina.smtpSsl).toBeFalse();
  });

  it('abre a aba de regime tributário do Fiscal com interruptores e sem a aba de bancos CNAB', async () => {
    const harness = await RouterTestingHarness.create();
    const pagina = await harness.navigateByUrl('/configuracoes/fiscal', FiscalConfiguracaoComponent);
    await harness.fixture.whenStable();
    pagina.aba.set('regime');
    harness.detectChanges();
    await harness.fixture.whenStable();
    harness.detectChanges();
    const raiz = harness.routeNativeElement as HTMLElement;
    expect(raiz.querySelectorAll('p-toggleswitch').length).toBe(2);
    expect(raiz.textContent).not.toContain('CNAB');
    expect(api.get).not.toHaveBeenCalledWith('/v1/configuracoes/cnab');
  });
});
