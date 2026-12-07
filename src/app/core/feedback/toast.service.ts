import { Injectable, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

export type TipoToast = 'sucesso' | 'erro' | 'aviso' | 'info';

const SEM_CONEXAO = 'Sem conexão com o servidor. Confira a internet e tente de novo.';

const AVISOS_POR_STATUS: Record<number, string> = {
  403: 'Você não tem permissão para fazer isso.',
  413: 'O arquivo é grande demais.',
  429: 'Muitas tentativas seguidas. Aguarde um pouco e tente de novo.',
};

const TEXTO_TECNICO = /exception|http failure|status code|sqlstate|violates|duplicate key|null value|npgsql|stack trace|one or more|field is required|object reference|timeout expired|unexpected token|[{}]/i;

export interface Toast {
  id: number;
  tipo: TipoToast;
  titulo: string;
  mensagem?: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private seq = 0;
  readonly toasts = signal<Toast[]>([]);

  sucesso(titulo: string, mensagem?: string) { this.adicionar('sucesso', titulo, mensagem); }
  erro(titulo: string, mensagem?: string)    { this.adicionar('erro', titulo, mensagem); }
  aviso(titulo: string, mensagem?: string)   { this.adicionar('aviso', titulo, mensagem); }
  info(titulo: string, mensagem?: string)    { this.adicionar('info', titulo, mensagem); }

  erroServidor(err: unknown, fallback = 'Ocorreu um erro inesperado.') {
    this.erro('Erro', this.mensagemServidor(err, fallback));
  }

  mensagemServidor(err: unknown, fallback = 'Ocorreu um erro inesperado.'): string {
    if (!(err instanceof HttpErrorResponse)) return fallback;
    if (err.status === 0) return SEM_CONEXAO;

    const corpo = err.error;
    const texto: unknown = corpo?.erro?.mensagem ?? corpo?.erro ?? corpo?.detail ?? corpo?.mensagem;
    const explicativo = typeof texto === 'string' && texto.trim() !== '' && corpo?.title !== 'Erro interno' && !TEXTO_TECNICO.test(texto);

    return explicativo ? (texto as string) : AVISOS_POR_STATUS[err.status] ?? fallback;
  }

  remover(id: number) {
    this.toasts.update(list => list.filter(t => t.id !== id));
  }

  private adicionar(tipo: TipoToast, titulo: string, mensagem?: string) {
    const id = ++this.seq;
    this.toasts.update(list => [...list, { id, tipo, titulo, mensagem }]);
    setTimeout(() => this.remover(id), 5000);
  }
}
