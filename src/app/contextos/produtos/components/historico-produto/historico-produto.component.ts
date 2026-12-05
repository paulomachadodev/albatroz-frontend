import { Component, DestroyRef, effect, inject, input, signal, untracked } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Subscription } from 'rxjs';
import { ProdutosService } from '../../services/produtos.service';
import { ToastService } from '../../../../core/feedback/toast.service';
import { ListagemPaginadaComponent } from '../../../../shared/components/listagem-paginada/listagem-paginada.component';
import { RegistroHistoricoExibido, montarRegistroHistorico } from '../../utils/historico-produto';

@Component({
  selector: 'app-historico-produto',
  standalone: true,
  imports: [NgTemplateOutlet, ListagemPaginadaComponent],
  templateUrl: './historico-produto.component.html',
  host: { class: 'block' }
})
export class HistoricoProdutoComponent {
  private readonly produtosService = inject(ProdutosService);
  private readonly toast = inject(ToastService);

  idProduto = input.required<number>();
  versao = input(0);

  readonly opcoesTamanho = [20, 50, 100];
  registros = signal<RegistroHistoricoExibido[]>([]);
  carregando = signal(true);
  falhou = signal(false);
  paginaAtual = signal(1);
  tamanhoPagina = signal(20);
  totalPaginas = signal(0);
  totalRegistros = signal(0);

  private expandidos = signal<ReadonlySet<string>>(new Set());
  private imagensIndisponiveis = signal<ReadonlySet<string>>(new Set());
  private requisicao?: Subscription;

  constructor() {
    effect(() => {
      this.idProduto();
      this.versao();
      untracked(() => this.carregar(1));
    });
    inject(DestroyRef).onDestroy(() => this.requisicao?.unsubscribe());
  }

  carregar(pagina: number) {
    this.requisicao?.unsubscribe();
    this.carregando.set(true);
    this.falhou.set(false);
    this.imagensIndisponiveis.set(new Set());
    this.paginaAtual.set(pagina);
    this.requisicao = this.produtosService.obterHistorico(this.idProduto(), pagina, this.tamanhoPagina()).subscribe({
      next: resposta => {
        this.registros.set((resposta.dados?.dados ?? []).map(montarRegistroHistorico));
        this.totalPaginas.set(resposta.dados?.totalPaginas ?? 0);
        this.totalRegistros.set(resposta.dados?.totalRegistros ?? 0);
        this.expandidos.set(new Set());
        this.carregando.set(false);
      },
      error: erro => {
        this.registros.set([]);
        this.totalPaginas.set(0);
        this.totalRegistros.set(0);
        this.falhou.set(true);
        this.carregando.set(false);
        this.toast.erroServidor(erro, 'Não foi possível carregar o histórico.');
      }
    });
  }

  mudarTamanho(tamanho: number) {
    this.tamanhoPagina.set(tamanho);
    this.carregar(1);
  }

  imagemIndisponivel(url: string): boolean {
    return this.imagensIndisponiveis().has(url);
  }

  marcarImagemIndisponivel(url: string) {
    this.imagensIndisponiveis.update(atuais => new Set(atuais).add(url));
  }

  expandido(chave: string): boolean {
    return this.expandidos().has(chave);
  }

  alternarTexto(chave: string) {
    this.expandidos.update(atuais => {
      const novos = new Set(atuais);
      if (!novos.delete(chave)) novos.add(chave);
      return novos;
    });
  }
}
