import { HttpErrorResponse } from '@angular/common/http';
import { ToastService } from './toast.service';

const falha = (status: number, error?: unknown) => new HttpErrorResponse({ status, error });

describe('ToastService.mensagemServidor', () => {
  const mensagem = (erro: unknown) => new ToastService().mensagemServidor(erro, 'Falhou.');

  it('mostra o aviso escrito pela API', () => {
    expect(mensagem(falha(400, { erro: 'E-mail já cadastrado.' }))).toBe('E-mail já cadastrado.');
    expect(mensagem(falha(409, { detail: 'Cupom vencido.' }))).toBe('Cupom vencido.');
    expect(mensagem(falha(422, { erro: { codigo: 'VALIDACAO', mensagem: 'Informe a data.' } }))).toBe('Informe a data.');
    expect(mensagem(falha(400, { mensagem: 'Cartão já cadastrado.' }))).toBe('Cartão já cadastrado.');
  });

  it('troca texto técnico pelo aviso simples', () => {
    expect(mensagem(falha(400, { erro: 'NpgsqlException: duplicate key' }))).toBe('Falhou.');
    expect(mensagem(falha(500, { title: 'Erro interno', detail: 'Ocorreu um erro inesperado.' }))).toBe('Falhou.');
    expect(mensagem(falha(502, '<html></html>'))).toBe('Falhou.');
  });

  it('nunca devolve o título do corpo nem a mensagem do erro', () => {
    expect(mensagem(falha(400, { title: 'Bad Request' }))).toBe('Falhou.');
    expect(mensagem(falha(404))).toBe('Falhou.');
    expect(mensagem(falha(400, { erro: '   ' }))).toBe('Falhou.');
    expect(mensagem(new Error('Cannot read properties of undefined'))).toBe('Falhou.');
  });

  it('explica falta de conexão, permissão, tamanho e limite de tentativas', () => {
    expect(mensagem(falha(0))).toContain('Sem conexão');
    expect(mensagem(falha(403))).toContain('permissão');
    expect(mensagem(falha(413))).toContain('grande demais');
    expect(mensagem(falha(429))).toContain('Muitas tentativas');
  });
});
