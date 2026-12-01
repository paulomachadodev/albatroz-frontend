import { Injectable, inject, signal } from '@angular/core';
import { Observable, Subject, firstValueFrom } from 'rxjs';
import { ToastService } from '../../../core/feedback/toast.service';
import { ProdutosService } from './produtos.service';

export interface ImagensDoProdutoAlteradas {
  idProduto: number;
  urlImagemPrincipal?: string;
  quantidadeImagens: number;
}

export interface EnvioDeImagem {
  descricao: string;
  executar: () => Observable<unknown>;
}

export interface ProgressoDoEnvio {
  concluidas: number;
  total: number;
}

@Injectable({ providedIn: 'root' })
export class EnvioImagensProdutoService {
  private readonly produtosService = inject(ProdutosService);
  private readonly toast = inject(ToastService);
  private readonly progressos = signal<ReadonlyMap<number, ProgressoDoEnvio>>(new Map());
  private readonly alteracoes = new Subject<ImagensDoProdutoAlteradas>();

  readonly alteradas$ = this.alteracoes.asObservable();

  progresso(idProduto: number): ProgressoDoEnvio | null {
    return this.progressos().get(idProduto) ?? null;
  }

  envioDeArquivo(idProduto: number, arquivo: File): EnvioDeImagem {
    return { descricao: arquivo.name, executar: () => this.produtosService.uploadImagem(idProduto, arquivo) };
  }

  envioDeLink(idProduto: number, link: string): EnvioDeImagem {
    return { descricao: 'link', executar: () => this.produtosService.uploadImagemPorUrl(idProduto, link) };
  }

  async enviar(idProduto: number, envios: EnvioDeImagem[]) {
    if (envios.length === 0 || this.progresso(idProduto)) return;

    this.registrar(idProduto, { concluidas: 0, total: envios.length });
    let enviadas = 0;
    for (const [posicao, envio] of envios.entries()) {
      try {
        await firstValueFrom(envio.executar());
        enviadas++;
      } catch (erro) {
        this.toast.erroServidor(erro, `Não foi possível enviar a imagem (${envio.descricao}).`);
      }
      this.registrar(idProduto, { concluidas: posicao + 1, total: envios.length });
    }

    if (enviadas > 0) {
      this.toast.sucesso(enviadas > 1 ? `${enviadas} imagens enviadas.` : 'Imagem enviada.');
      await this.publicarAlteracao(idProduto);
    }
    this.encerrar(idProduto);
  }

  private async publicarAlteracao(idProduto: number) {
    try {
      const resposta = await firstValueFrom(this.produtosService.obter(idProduto));
      const imagens = resposta.dados?.imagens ?? [];
      this.alteracoes.next({ idProduto, urlImagemPrincipal: imagens[0]?.url, quantidadeImagens: imagens.length });
    } catch (erro) {
      this.toast.erroServidor(erro, 'Imagens enviadas. Atualize a página para ver a miniatura.');
    }
  }

  private registrar(idProduto: number, progresso: ProgressoDoEnvio) {
    this.progressos.update(atual => new Map(atual).set(idProduto, progresso));
  }

  private encerrar(idProduto: number) {
    this.progressos.update(atual => {
      const restante = new Map(atual);
      restante.delete(idProduto);
      return restante;
    });
  }
}
