import { Component, OnInit, signal, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ProdutosService } from '../../services/produtos.service';
import { ImagemCandidata, STATUS_IMAGEM_CANDIDATA } from '../../models/produto.model';
import { AuthService } from '../../../../core/auth/auth.service';
import { ToastService } from '../../../../core/feedback/toast.service';
import { ListagemPaginadaComponent } from '../../../../shared/components/listagem-paginada/listagem-paginada.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { BreadcrumbComponent } from '../../../../shared/components/breadcrumb/breadcrumb.component';
import { BtnIconeComponent } from '../../../../shared/components/btn-icone/btn-icone.component';
import { SelectMultiComponent } from '../../../../shared/components/select-multi/select-multi.component';

@Component({
  selector: 'app-produtos-revisar-imagens',
  standalone: true,
  imports: [BtnIconeComponent, RouterLink, FormsModule, SelectMultiComponent, ListagemPaginadaComponent, PageHeaderComponent, BreadcrumbComponent],
  templateUrl: './produtos-revisar-imagens.component.html',
  host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class ProdutosRevisarImagensComponent implements OnInit {
  readonly STATUS = STATUS_IMAGEM_CANDIDATA;
  readonly podeDecidir = inject(AuthService).temPermissao('produtos_massa:editar');

  carregando = signal(true);
  itens = signal<ImagemCandidata[]>([]);
  totalRegistros = signal(0);
  paginaAtual = signal(1);
  totalPaginas = signal(1);
  tamanhoPagina = signal(20);

  processandoId = signal<number | null>(null);

  texto = '';
  statusFiltro: number[] = [this.STATUS.PENDENTE];
  readonly opcoesStatus = [
    { valor: this.STATUS.PENDENTE, rotulo: 'Pendente' },
    { valor: this.STATUS.APROVADA, rotulo: 'Aprovada' },
    { valor: this.STATUS.REJEITADA, rotulo: 'Rejeitada' }
  ];

  constructor(
    private produtosService: ProdutosService,
    private toast: ToastService
  ) {}

  ngOnInit() {
    this.carregar();
  }

  carregar(pagina = 1) {
    this.carregando.set(true);
    this.produtosService.listarImagensCandidatas(
      { pagina, tamanho: this.tamanhoPagina() },
      { texto: this.texto.trim() || undefined, status: this.statusFiltro.length > 0 ? this.statusFiltro : undefined }
    ).subscribe({
      next: res => {
        this.itens.set(res.dados?.dados ?? []);
        this.totalRegistros.set(res.dados?.totalRegistros ?? 0);
        this.paginaAtual.set(res.dados?.paginaAtual ?? 1);
        this.totalPaginas.set(res.dados?.totalPaginas ?? 1);
        this.carregando.set(false);
      },
      error: err => {
        this.toast.erroServidor(err, 'Não foi possível carregar as imagens candidatas.');
        this.carregando.set(false);
      }
    });
  }

  aplicarFiltros() {
    this.carregar(1);
  }

  limparFiltros() {
    this.texto = '';
    this.statusFiltro = [this.STATUS.PENDENTE];
    this.carregar(1);
  }

  aoMudarPagina(pagina: number) {
    this.carregar(pagina);
  }

  aoMudarTamanhoPagina(tamanho: number) {
    this.tamanhoPagina.set(tamanho);
    this.carregar(1);
  }

  aprovar(item: ImagemCandidata) {
    if (!this.podeDecidir) return;
    this.processandoId.set(item.id);
    this.produtosService.aprovarImagemCandidata(item.id).subscribe({
      next: () => {
        this.processandoId.set(null);
        this.toast.sucesso(`Imagem aprovada — adicionada à galeria de ${item.nomeProduto}.`);
        this.carregar(this.paginaAtual());
      },
      error: err => {
        this.processandoId.set(null);
        this.toast.erroServidor(err, 'Não foi possível aprovar a imagem — o link de origem pode ter caído.');
      }
    });
  }

  rejeitar(item: ImagemCandidata) {
    if (!this.podeDecidir) return;
    this.alterarStatus(item, this.STATUS.REJEITADA, 'Imagem rejeitada.');
  }

  reabrir(item: ImagemCandidata) {
    if (!this.podeDecidir) return;
    this.alterarStatus(item, this.STATUS.PENDENTE, 'Imagem reaberta para revisão.');
  }

  private alterarStatus(item: ImagemCandidata, status: number, mensagemSucesso: string) {
    this.processandoId.set(item.id);
    this.produtosService.alterarStatusImagemCandidata(item.id, status).subscribe({
      next: () => {
        this.processandoId.set(null);
        this.toast.sucesso(mensagemSucesso);
        this.carregar(this.paginaAtual());
      },
      error: err => {
        this.processandoId.set(null);
        this.toast.erroServidor(err, 'Não foi possível alterar o status da imagem.');
      }
    });
  }

  rotuloFonte(fonte: string): string {
    return fonte === 'mercado_livre' ? 'Mercado Livre' : fonte;
  }

  rotuloStatus(status: number): string {
    const mapa: Record<number, string> = { 0: 'Pendente', 1: 'Aprovada', 2: 'Rejeitada' };
    return mapa[status] ?? String(status);
  }

  classeStatus(status: number): string {
    const mapa: Record<number, string> = {
      0: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
      1: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
      2: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400'
    };
    return mapa[status] ?? 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300';
  }
}
