import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { throwError } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { LoginComponent } from './login.component';

describe('LoginComponent: mensagem de erro', () => {
  const mensagem = (status: number, error?: unknown) => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { login: () => throwError(() => new HttpErrorResponse({ status, error })) } },
        { provide: Router, useValue: {} }
      ]
    });
    const tela = TestBed.runInInjectionContext(() => new LoginComponent());
    tela.form.setValue({ email: 'pessoa@exemplo.com', senha: 'senha-teste', lembrar: true });
    tela.submeter();
    return tela.erro();
  };

  it('fala em senha incorreta no 401, mesmo com o detalhe genérico da API', () => {
    expect(mensagem(401, { title: 'NAO_AUTORIZADO', detail: 'Sem permissão para esta operação.' })).toContain('senha incorretos');
  });

  it('mostra a explicação da API no bloqueio de conta', () => {
    expect(mensagem(400, { title: 'VALIDACAO', detail: 'Conta bloqueada. Aguarde ou contate o administrador.' })).toContain('Conta bloqueada');
  });

  it('não culpa a senha quando a falha é outra', () => {
    expect(mensagem(500)).toBe('Não foi possível entrar. Tente de novo.');
    expect(mensagem(400)).toBe('Não foi possível entrar. Tente de novo.');
    expect(mensagem(0)).toContain('Sem conexão');
  });
});
