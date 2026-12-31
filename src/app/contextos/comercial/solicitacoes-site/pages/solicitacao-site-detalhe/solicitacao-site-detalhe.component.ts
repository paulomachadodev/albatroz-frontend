import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SelectModule } from 'primeng/select';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../../core/auth/auth.service';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { BreadcrumbComponent } from '../../../../../shared/components/breadcrumb/breadcrumb.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../../../../shared/components/page-header/page-header.component';
import { MascaraPipe, MoedaPipe } from '../../../../../shared/pipes/formatacao.pipes';
import { PERFIL_SELECT_PT } from '../../../../../shared/utils/pt-select';
import { CLASSE_BADGE } from '../../../../administracao/configuracoes/pages/configuracoes-pagina/badge-estado';
import {
  OrigemItemSolicitacaoSite, SEM_VENDEDOR, SituacaoSolicitacaoSite, SolicitacaoSiteDetalhe, VendedorSolicitacaoSite, proximaSituacaoSolicitacaoSite,
  rotuloSituacaoSolicitacaoSite, solicitacaoSiteAberta, tomSituacaoSolicitacaoSite
} from '../../models/solicitacao-site.model';
import { AvisoSeparadoWhatsappComponent } from '../../components/aviso-separado-whatsapp.component';
import { SolicitacoesSiteService } from '../../services/solicitacoes-site.service';
import { baixarArquivo } from '../../utils/baixar-arquivo';
import { imprimirArquivo } from '../../utils/imprimir-arquivo';

type Aba = 'itens' | 'observacao' | 'historico';

@Component({
  selector: 'app-solicitacao-site-detalhe',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, SelectModule, MoedaPipe, MascaraPipe, BreadcrumbComponent, PageHeaderComponent, ModalComponent, AvisoSeparadoWhatsappComponent],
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
  readonly podeAdministrarVendedor = this.auth.temPermissao('solicitacoes_site:administrar');
  readonly podeVerContato = this.auth.temPermissao('contatos:ler');
  readonly rotuloSituacao = rotuloSituacaoSolicitacaoSite;
  readonly origemLista = OrigemItemSolicitacaoSite.Lista;
  readonly selectPt = PERFIL_SELECT_PT;
  readonly abas: { id: Aba; rotulo: string }[] = [
    { id: 'itens', rotulo: 'Itens' },
    { id: 'observacao', rotulo: 'Observação' },
    { id: 'historico', rotulo: 'Histórico' }
  ];

  readonly abaAtiva = signal<Aba>('itens');

  readonly carregando = signal(true);
  readonly processando = signal(false);
  readonly baixandoPdf = signal(false);
  readonly imprimindo = signal(false);
  readonly detalhe = signal<SolicitacaoSiteDetalhe | null>(null);
  readonly modalCancelarAberto = signal(false);
  readonly avisoAberto = signal(false);
  readonly salvandoObservacao = signal(false);
  readonly carregandoVendedores = signal(true);
  readonly vendedores = signal<VendedorSolicitacaoSite[]>([]);
  readonly vendedorSelecionado = signal(SEM_VENDEDOR.id);
  readonly salvandoVendedor = signal(false);

  observacaoEquipe = '';
  motivoCancelamento = '';

  readonly proxima = computed(() => {
    const atual = this.detalhe();
    return atual && this.podeEditar ? proximaSituacaoSolicitacaoSite(atual.situacao) : null;
  });
  readonly opcoesVendedor = computed(() => {
    const atual = this.detalhe();
    const ativos = this.vendedores();
    const gravadoForaDosAtivos = atual?.idVendedor != null && !ativos.some(vendedor => vendedor.id === atual.idVendedor);
    const opcoes = gravadoForaDosAtivos ? [{ id: atual.idVendedor!, nome: atual.nomeVendedor ?? 'Vendedor inativo' }, ...ativos] : ativos;
    const podeFicarSemVendedor = atual?.situacao === SituacaoSolicitacaoSite.Novo || atual?.idVendedor == null;
    return podeFicarSemVendedor ? [SEM_VENDEDOR, ...opcoes] : opcoes;
  });
  readonly faltaVendedor = computed(() => this.proxima()?.situacao === SituacaoSolicitacaoSite.EmSeparacao && this.detalhe()?.idVendedor == null);
  readonly semVendedor = computed(() => this.detalhe()?.idVendedor == null);
  readonly podeAlterarVendedor = computed(() => {
    if (!this.podeEditar) return false;
    return this.detalhe()?.idVendedor == null || this.podeAdministrarVendedor;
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
  readonly itensTrocados = computed(() => this.detalhe()?.itens.filter(item => item.trocado).length ?? 0);
  readonly itensComSugestao = computed(() => this.detalhe()?.itens.filter(item => item.pedeSugestao).length ?? 0);

  get id(): number {
    return Number(this.rota.snapshot.paramMap.get('id'));
  }

  observacaoAlterada(): boolean {
    return this.observacaoEquipe !== (this.detalhe()?.observacaoEquipe ?? '');
  }

  ngOnInit(): void {
    this.carregar();
    this.carregarVendedores();
  }

  carregar(): void {
    this.service.obter(this.id).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.carregando.set(false))).subscribe({
      next: detalhe => this.aplicar(detalhe),
      error: erro => this.toast.erroServidor(erro, 'Não foi possível carregar a solicitação.')
    });
  }

  definirVendedor(idEscolhido: number): void {
    const atual = this.detalhe();
    if (!atual || !this.podeAlterarVendedor() || this.salvandoVendedor()) return;
    const anterior = atual.idVendedor ?? SEM_VENDEDOR.id;
    if (idEscolhido === anterior) return;
    const idVendedor = idEscolhido === SEM_VENDEDOR.id ? null : idEscolhido;
    const nomeVendedor = idVendedor === null ? null : this.opcoesVendedor().find(vendedor => vendedor.id === idVendedor)?.nome ?? null;
    this.vendedorSelecionado.set(idEscolhido);
    this.salvandoVendedor.set(true);
    this.service.definirVendedor(atual.id, idVendedor).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.salvandoVendedor.set(false))).subscribe({
      next: () => {
        this.detalhe.update(detalhe => detalhe ? { ...detalhe, idVendedor, nomeVendedor } : detalhe);
        this.toast.sucesso('Vendedor salvo.');
      },
      error: erro => {
        this.vendedorSelecionado.set(anterior);
        this.toast.erroServidor(erro, 'Não foi possível salvar o vendedor.');
      }
    });
  }

  avancar(): void {
    const proxima = this.proxima();
    if (!proxima || this.processando() || this.salvandoVendedor() || this.faltaVendedor()) return;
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
    if (!atual || this.baixandoPdf() || this.salvandoVendedor() || this.semVendedor()) return;
    this.baixandoPdf.set(true);
    this.service.baixarPdf(atual.id).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.baixandoPdf.set(false))).subscribe({
      next: arquivo => baixarArquivo(arquivo, `${atual.codigo}.pdf`),
      error: erro => this.toast.erroServidor(erro, 'Não foi possível gerar o PDF.')
    });
  }

  imprimir(): void {
    const atual = this.detalhe();
    if (!atual || this.imprimindo() || this.salvandoVendedor() || this.semVendedor()) return;
    this.imprimindo.set(true);
    this.service.baixarPdf(atual.id).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.imprimindo.set(false))).subscribe({
      next: arquivo => imprimirArquivo(arquivo, () => this.toast.erro('Erro', 'Não foi possível imprimir. Use Baixar PDF e imprima o arquivo.')),
      error: erro => this.toast.erroServidor(erro, 'Não foi possível gerar o PDF.')
    });
  }

  private carregarVendedores(): void {
    this.service.listarVendedores().pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.carregandoVendedores.set(false))).subscribe({
      next: vendedores => this.vendedores.set(vendedores ?? []),
      error: erro => this.toast.erroServidor(erro, 'Não foi possível carregar os vendedores.')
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
    this.vendedorSelecionado.set(detalhe.idVendedor ?? SEM_VENDEDOR.id);
  }
}
