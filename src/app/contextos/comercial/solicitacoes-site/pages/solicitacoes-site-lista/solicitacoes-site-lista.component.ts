import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MultiSelectModule } from 'primeng/multiselect';
import { AuthService } from '../../../../../core/auth/auth.service';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { BreadcrumbComponent } from '../../../../../shared/components/breadcrumb/breadcrumb.component';
import { BtnIconeComponent } from '../../../../../shared/components/btn-icone/btn-icone.component';
import { ListagemPaginadaComponent } from '../../../../../shared/components/listagem-paginada/listagem-paginada.component';
import { PageHeaderComponent } from '../../../../../shared/components/page-header/page-header.component';
import { MoedaPipe, MascaraPipe } from '../../../../../shared/pipes/formatacao.pipes';
import { PT_MULTISELECT } from '../../../../../shared/utils/pt-multiselect';
import { AvisoSeparadoWhatsappComponent } from '../../components/aviso-separado-whatsapp.component';
import { baixarArquivo } from '../../utils/baixar-arquivo';
import { CLASSE_BADGE } from '../../../../administracao/configuracoes/pages/configuracoes-pagina/badge-estado';
import {
  FiltroSolicitacoesSite, OPCOES_SITUACAO_SOLICITACAO_SITE, SITUACOES_ABERTAS_SOLICITACAO_SITE, SituacaoSolicitacaoSite, SolicitacaoSiteResumo,
  rotuloSituacaoSolicitacaoSite, tomSituacaoSolicitacaoSite
} from '../../models/solicitacao-site.model';
import { SolicitacoesSiteService } from '../../services/solicitacoes-site.service';

@Component({
  selector: 'app-solicitacoes-site-lista',
  standalone: true,
  imports: [DatePipe, FormsModule, MultiSelectModule, MoedaPipe, MascaraPipe, ListagemPaginadaComponent, PageHeaderComponent, BreadcrumbComponent, BtnIconeComponent, AvisoSeparadoWhatsappComponent],
  templateUrl: './solicitacoes-site-lista.component.html',
  host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class SolicitacoesSiteListaComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly service = inject(SolicitacoesSiteService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);

  readonly podeEditar = this.auth.temPermissao('solicitacoes_site:editar');
  readonly multiselectPt = PT_MULTISELECT;
  readonly opcoesSituacao = OPCOES_SITUACAO_SOLICITACAO_SITE;
  readonly rotuloSituacao = rotuloSituacaoSolicitacaoSite;
  readonly porId = (item: SolicitacaoSiteResumo) => item.id;

  readonly carregando = signal(true);
  readonly itens = signal<SolicitacaoSiteResumo[]>([]);
  readonly totalRegistros = signal(0);
  readonly paginaAtual = signal(1);
  readonly totalPaginas = signal(1);
  readonly tamanhoPagina = signal(20);
  readonly baixandoPdf = signal<number | null>(null);
  readonly avisoParaEnviar = signal<SolicitacaoSiteResumo | null>(null);

  filtro: FiltroSolicitacoesSite = { situacoes: [...SITUACOES_ABERTAS_SOLICITACAO_SITE] };

  ngOnInit(): void {
    const estado = this.service.estadoLista;
    if (estado) {
      this.filtro = { ...estado.filtro, situacoes: [...(estado.filtro.situacoes ?? [])] };
      this.tamanhoPagina.set(estado.tamanhoPagina);
      this.carregar(estado.pagina);
    } else {
      this.carregar();
    }
    this.service.contarNovos().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ error: () => undefined });
  }

  carregar(pagina = 1): void {
    this.carregando.set(true);
    this.service.estadoLista = { filtro: { ...this.filtro }, pagina, tamanhoPagina: this.tamanhoPagina() };
    this.service.listar(pagina, this.tamanhoPagina(), this.filtroParaApi()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: resposta => {
        this.itens.set(resposta.dados ?? []);
        this.totalRegistros.set(resposta.totalRegistros ?? 0);
        this.paginaAtual.set(resposta.paginaAtual ?? 1);
        this.totalPaginas.set(resposta.totalPaginas || 1);
        this.carregando.set(false);
      },
      error: erro => {
        this.toast.erroServidor(erro, 'Não foi possível carregar as solicitações.');
        this.carregando.set(false);
      }
    });
  }

  aplicarFiltros(): void {
    this.carregar(1);
  }

  limparFiltros(): void {
    this.filtro = { situacoes: [...SITUACOES_ABERTAS_SOLICITACAO_SITE] };
    this.carregar(1);
  }

  aoMudarTamanhoPagina(tamanho: number): void {
    this.tamanhoPagina.set(tamanho);
    this.carregar(1);
  }

  classeSituacao(item: SolicitacaoSiteResumo): string {
    return CLASSE_BADGE[tomSituacaoSolicitacaoSite(item.situacao)];
  }

  avisoDisponivel(item: SolicitacaoSiteResumo): boolean {
    return this.podeEditar && item.situacao === SituacaoSolicitacaoSite.Separado;
  }

  baixarPdf(item: SolicitacaoSiteResumo): void {
    if (this.baixandoPdf() !== null) return;
    this.baixandoPdf.set(item.id);
    this.service.baixarPdf(item.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: arquivo => {
        baixarArquivo(arquivo, `${item.codigo}.pdf`);
        this.baixandoPdf.set(null);
      },
      error: erro => {
        this.toast.erroServidor(erro, 'Não foi possível gerar o PDF.');
        this.baixandoPdf.set(null);
      }
    });
  }

  private filtroParaApi(): FiltroSolicitacoesSite {
    const busca = this.filtro.busca?.trim();
    return {
      situacoes: this.filtro.situacoes?.length ? this.filtro.situacoes : undefined,
      busca: busca ? busca : undefined,
      de: this.filtro.de || undefined,
      ate: this.filtro.ate ? `${this.filtro.ate}T23:59:59` : undefined
    };
  }
}
