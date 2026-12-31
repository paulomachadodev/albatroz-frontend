import { Component, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { ConfirmService } from '../../../core/feedback/confirm.service';
import { ToastService } from '../../../core/feedback/toast.service';
import { ApiService } from '../../../core/http/api.service';
import { IntegracoesConfiguracaoComponent } from './pages/configuracoes-pagina/integracoes-configuracao.component';

@Component({ standalone: true, template: '' }) class VazioComponent {}

const versao = '00000000-0000-0000-0000-000000000001';
const feedLocalConfigurado = { storeCode: '12345', tokenMascarado: '••••••••cdef', versao };

describe('Integrações — Inventário Local (Google)', () => {
  let api: { get: jasmine.Spy; put: jasmine.Spy; post: jasmine.Spy; delete: jasmine.Spy };
  let toast: { erro: jasmine.Spy; erroServidor: jasmine.Spy; sucesso: jasmine.Spy; aviso: jasmine.Spy; mensagemServidor: jasmine.Spy };
  let confirmacao: { confirmar: jasmine.Spy };

  beforeEach(() => {
    api = {
      get: jasmine.createSpy('get').and.callFake((url: string) => of({ sucesso: true, dados: url.includes('feed-local') ? feedLocalConfigurado : [] })),
      put: jasmine.createSpy('put').and.returnValue(of({ sucesso: true, dados: { storeCode: '12345', tokenNovo: null, tokenMascarado: '••••••••cdef', versao } })),
      post: jasmine.createSpy('post').and.returnValue(of({ sucesso: true, dados: { storeCode: '12345', token: 'token-claro-abcdef', versao } })),
      delete: jasmine.createSpy('delete').and.returnValue(of({ sucesso: true, dados: null }))
    };
    toast = { erro: jasmine.createSpy(), erroServidor: jasmine.createSpy(), sucesso: jasmine.createSpy(), aviso: jasmine.createSpy(), mensagemServidor: jasmine.createSpy().and.returnValue('Mensagem do servidor') };
    confirmacao = { confirmar: jasmine.createSpy('confirmar').and.resolveTo(true) };
    if (!navigator.clipboard) {
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.resolve() }, configurable: true });
    }
    spyOn(navigator.clipboard, 'writeText').and.resolveTo(undefined);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'configuracoes/catalogos', component: VazioComponent }]),
        { provide: AuthService, useValue: { usuario: signal({ id: 1 }), empresaIdAtual: () => 1, temPermissao: () => true } },
        { provide: ApiService, useValue: api },
        { provide: ToastService, useValue: toast },
        { provide: ConfirmService, useValue: confirmacao }
      ]
    });
  });

  function montar() {
    const fixture = TestBed.createComponent(IntegracoesConfiguracaoComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('carrega o código da loja e o token mascarado já configurados', () => {
    const fixture = montar();
    expect(fixture.componentInstance.storeCodeFeedLocal).toBe('12345');
    expect(fixture.componentInstance.tokenMascaradoFeedLocal).toBe('••••••••cdef');
    expect(fixture.nativeElement.textContent).toContain('••••••••cdef');
    expect(fixture.nativeElement.textContent).not.toContain('token-claro-abcdef');
  });

  it('exige o código da loja antes de salvar', () => {
    api.get.and.callFake((url: string) => of({ sucesso: true, dados: url.includes('feed-local') ? null : [] }));
    const fixture = montar();
    fixture.componentInstance.storeCodeFeedLocal = '   ';
    fixture.componentInstance.salvarFeedLocal();
    expect(api.put).not.toHaveBeenCalled();
    expect(toast.erro).toHaveBeenCalled();
  });

  it('salva o código da loja informando a versão esperada', () => {
    const fixture = montar();
    fixture.componentInstance.storeCodeFeedLocal = '99999';
    fixture.componentInstance.salvarFeedLocal();
    expect(api.put).toHaveBeenCalledWith('/v1/configuracoes/feed-local', { storeCode: '99999', gerarNovoToken: false, versaoEsperada: versao });
    expect(toast.sucesso).toHaveBeenCalled();
  });

  it('pede confirmação antes de gerar um novo token', async () => {
    const fixture = montar();
    await fixture.componentInstance.gerarNovoTokenFeedLocal();
    expect(confirmacao.confirmar).toHaveBeenCalled();
    expect(api.put).toHaveBeenCalledWith('/v1/configuracoes/feed-local', { storeCode: '12345', gerarNovoToken: true, versaoEsperada: versao });
  });

  it('não gera novo token quando a confirmação é negada', async () => {
    confirmacao.confirmar.and.resolveTo(false);
    const fixture = montar();
    await fixture.componentInstance.gerarNovoTokenFeedLocal();
    expect(api.put).not.toHaveBeenCalled();
  });

  it('mostra o token em claro recebido ao gerar um novo token', async () => {
    api.put.and.returnValue(of({ sucesso: true, dados: { storeCode: '12345', tokenNovo: 'token-novo-xyz', tokenMascarado: '••••••••-xyz', versao } }));
    const fixture = montar();
    await fixture.componentInstance.gerarNovoTokenFeedLocal();
    fixture.detectChanges();
    expect(fixture.componentInstance.mostrarTokenFeedLocal()).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('token-novo-xyz');
  });

  it('revela o token e copia a URL do feed quando ainda não está visível', async () => {
    const fixture = montar();
    await fixture.componentInstance.copiarUrlFeedLocal();
    expect(api.post).toHaveBeenCalledWith('/v1/configuracoes/feed-local/revelar-token', {});
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(jasmine.stringMatching(/token-claro-abcdef/));
    expect(toast.sucesso).toHaveBeenCalled();
    expect(fixture.componentInstance.mostrarTokenFeedLocal()).toBeTrue();
  });

  it('copia direto quando o token já foi revelado, sem chamar o servidor de novo', async () => {
    const fixture = montar();
    fixture.componentInstance.tokenClaroFeedLocal = 'ja-revelado';
    await fixture.componentInstance.copiarUrlFeedLocal();
    expect(api.post).not.toHaveBeenCalled();
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(jasmine.stringMatching(/ja-revelado/));
  });

  it('avisa e recarrega quando o salvamento esbarra em conflito de versão', () => {
    api.put.and.returnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    const fixture = montar();
    api.get.calls.reset();
    fixture.componentInstance.storeCodeFeedLocal = '12345';
    fixture.componentInstance.salvarFeedLocal();
    expect(toast.aviso).toHaveBeenCalled();
    expect(api.get).toHaveBeenCalledWith('/v1/configuracoes/feed-local');
  });

  it('não permite gerar token ou revelar antes de existir configuração salva', () => {
    api.get.and.callFake((url: string) => of({ sucesso: true, dados: url.includes('feed-local') ? null : [] }));
    const fixture = montar();
    fixture.detectChanges();
    const botoes = Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button')).filter(b => /Revelar token|Gerar novo token/.test(b.textContent ?? ''));
    expect(botoes.length).toBeGreaterThan(0);
    for (const botao of botoes) expect(botao.disabled).toBeTrue();
  });
});
