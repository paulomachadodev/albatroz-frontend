import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../../core/auth/auth.service';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { BreadcrumbComponent } from '../../../../../shared/components/breadcrumb/breadcrumb.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../../../../shared/components/page-header/page-header.component';
import { MascaraPipe, MoedaPipe } from '../../../../../shared/pipes/formatacao.pipes';
import { CLASSE_BADGE } from '../../../../administracao/configuracoes/pages/configuracoes-pagina/badge-estado';
import {
  OrigemItemSolicitacaoSite, SituacaoSolicitacaoSite, SolicitacaoSiteDetalhe, proximaSituacaoSolicitacaoSite, rotuloSituacaoSolicitacaoSite,
  solicitacaoSiteAberta, tomSituacaoSolicitacaoSite
} from '../../models/solicitacao-site.model';
import { AvisoSeparadoWhatsappComponent } from '../../components/aviso-separado-whatsapp.component';
import { SolicitacoesSiteService } from '../../services/solicitacoes-site.service';
import { baixarArquivo } from '../../utils/baixar-arquivo';
import { imprimirArquivo } from '../../utils/imprimir-arquivo';

@Component({
  selector: 'app-solicitacao-site-detalhe',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, MoedaPipe, MascaraPipe, BreadcrumbComponent, PageHeaderComponent, ModalComponent, AvisoSeparadoWhatsappComponent],
  templateUrl: './solicitacao-site-detalhe.component.html',
  host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class SolicitacaoSiteDetalheComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly service = inject(SolicitacoesSiteService);
  private readonly rota = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly podeEditar = this.auth.temPermissao('solicitacoes_site:editar');
  readonly podeCancelar = this.auth.temPermissao('solicitacoes_site:excluir');
  readonly podeVerContato = this.auth.temPermissao('contatos:ler');
  readonly rotuloSituacao = rotuloSituacaoSolicitacaoSite;
  readonly origemLista = OrigemItemSolicitacaoSite.Lista;

  readonly carregando = signal(true);
  readonly processando = signal(false);
  readonly baixandoPdf = signal(false);
  readonly imprimindo = signal(false);
  readonly detalhe = signal<SolicitacaoSiteDetalhe | null>(null);
  readonly modalCancelarAberto = signal(false);
  readonly avisoAberto = signal(false);
  readonly salvandoObservacao = signal(false);

  observacaoEquipe = '';
  motivoCancelamento = '';

  readonly proxima = computed(() => {
    const atual = this.detalhe();
    return atual && this.podeEditar ? proximaSituacaoSolicitacaoSite(atual.situacao) : null;
  });
  readonly avisoDisponivel = computed(() => this.detalhe()?.situacao === SituacaoSolicitacaoSite.Separado && this.podeEditar);
  readonly cancelavel = computed(() => {
    const atual = this.detalhe();
    return !!atual && this.podeEditar && this.podeCancelar && solicitacaoSiteAberta(atual.situacao);
  });
  readonly classeSituacao = computed(() => {
    const atual = this.detalhe();
    return atual ? CLASSE_BADGE[tomSituacaoSolicitacaoSite(atual.situacao)] : '';
  });
  readonly observacaoAlterada = computed(() => this.observacaoEquipe !== (this.detalhe()?.observacaoEquipe ?? ''));
  readonly itensTrocados = computed(() => this.detalhe()?.itens.filter(item => item.trocado).length ?? 0);
  readonly itensComSugestao = computed(() => this.detalhe()?.itens.filter(item => item.pedeSugestao).length ?? 0);

  get id(): number {
    return Number(this.rota.snapshot.paramMap.get('id'));
  }

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.service.obter(this.id).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.carregando.set(false))).subscribe({
      next: detalhe => this.aplicar(detalhe),
      error: erro => this.toast.erroServidor(erro, 'Não foi possível carregar a solicitação.')
    });
  }

  avancar(): void {
    const proxima = this.proxima();
    if (!proxima || this.processando()) return;
    this.mudarSituacao(proxima.situacao, null, () => this.toast.sucesso('Situação atualizada.'));
  }

  abrirCancelamento(): void {
    this.motivoCancelamento = '';
    this.modalCancelarAberto.set(true);
  }

  fecharCancelamento(): void {
    this.modalCancelarAberto.set(false);
  }

  confirmarCancelamento(): void {
    const motivo = this.motivoCancelamento.trim();
    if (!motivo || this.processando()) return;
    this.mudarSituacao(SituacaoSolicitacaoSite.Cancelado, motivo, () => {
      this.modalCancelarAberto.set(false);
      this.toast.sucesso('Solicitação cancelada.');
    });
  }

  salvarObservacao(): void {
    if (this.salvandoObservacao() || !this.observacaoAlterada()) return;
    this.salvandoObservacao.set(true);
    const texto = this.observacaoEquipe.trim();
    this.service.anotar(this.id, texto ? texto : null).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.salvandoObservacao.set(false))).subscribe({
      next: () => {
        this.toast.sucesso('Observação salva.');
        this.carregar();
      },
      error: erro => this.toast.erroServidor(erro, 'Não foi possível salvar a observação.')
    });
  }

  baixarPdf(): void {
    const atual = this.detalhe();
    if (!atual || this.baixandoPdf()) return;
    this.baixandoPdf.set(true);
    this.service.baixarPdf(atual.id).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.baixandoPdf.set(false))).subscribe({
      next: arquivo => baixarArquivo(arquivo, `${atual.codigo}.pdf`),
      error: erro => this.toast.erroServidor(erro, 'Não foi possível gerar o PDF.')
    });
  }

  imprimir(): void {
    const atual = this.detalhe();
    if (!atual || this.imprimindo()) return;
    this.imprimindo.set(true);
    this.service.baixarPdf(atual.id).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.imprimindo.set(false))).subscribe({
      next: arquivo => imprimirArquivo(arquivo, () => this.toast.erro('Erro', 'Não foi possível imprimir. Use Baixar PDF e imprima o arquivo.')),
      error: erro => this.toast.erroServidor(erro, 'Não foi possível gerar o PDF.')
    });
  }

  private mudarSituacao(situacao: SituacaoSolicitacaoSite, observacao: string | null, aoConcluir: () => void): void {
    this.processando.set(true);
    this.service.mudarSituacao(this.id, situacao, observacao).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.processando.set(false))).subscribe({
      next: () => {
        aoConcluir();
        this.carregar();
        this.service.contarNovos().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ error: () => undefined });
      },
      error: erro => this.toast.erroServidor(erro, 'Não foi possível mudar a situação.')
    });
  }

  private aplicar(detalhe: SolicitacaoSiteDetalhe): void {
    this.detalhe.set(detalhe);
    this.observacaoEquipe = detalhe.observacaoEquipe ?? '';
  }
}
