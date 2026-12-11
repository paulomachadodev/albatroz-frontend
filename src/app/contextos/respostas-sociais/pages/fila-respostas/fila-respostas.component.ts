import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { ConfirmService } from '../../../../core/feedback/confirm.service';
import { ToastService } from '../../../../core/feedback/toast.service';
import { BreadcrumbComponent } from '../../../../shared/components/breadcrumb/breadcrumb.component';
import { BtnIconeComponent } from '../../../../shared/components/btn-icone/btn-icone.component';
import { ListagemPaginadaComponent } from '../../../../shared/components/listagem-paginada/listagem-paginada.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { CLASSE_BADGE } from '../../../administracao/configuracoes/pages/configuracoes-pagina/badge-estado';
import {
  CANAL_COMENTARIO_INSTAGRAM, InteracaoSocial, OPCOES_SITUACAO, SituacaoInteracao, TOM_SITUACAO, rotuloIntencao, rotuloSituacao
} from '../../models/respostas-sociais.model';
import { RespostasSociaisService } from '../../services/respostas-sociais.service';

const LIMITE_RESPOSTA = 2200;

@Component({
  selector: 'app-fila-respostas',
  standalone: true,
  imports: [DatePipe, FormsModule, ListagemPaginadaComponent, PageHeaderComponent, BreadcrumbComponent, BtnIconeComponent],
  templateUrl: './fila-respostas.component.html',
  host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class FilaRespostasComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly service = inject(RespostasSociaisService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  readonly podeAprovar = this.auth.temPermissao('respostas_sociais:aprovar');
  readonly opcoesSituacao = OPCOES_SITUACAO;
  readonly classeBadge = CLASSE_BADGE;
  readonly limiteResposta = LIMITE_RESPOSTA;
  readonly rotuloIntencao = rotuloIntencao;
  readonly rotuloSituacao = rotuloSituacao;
  readonly pendentes = this.service.pendentes;

  readonly carregando = signal(true);
  readonly processando = signal<number | null>(null);
  readonly itens = signal<InteracaoSocial[]>([]);
  readonly totalRegistros = signal(0);
  readonly paginaAtual = signal(1);
  readonly totalPaginas = signal(1);
  readonly tamanhoPagina = signal(10);
  readonly edicoes = signal<Record<number, string>>({});
  readonly avisoPendentes = computed(() => {
    const total = this.pendentes();
    return total === 1 ? '1 resposta espera uma pessoa.' : `${total} respostas esperam uma pessoa.`;
  });

  filtro: { situacao?: number } = {};

  readonly porId = (item: InteracaoSocial) => item.id;

  ngOnInit(): void {
    this.carregar();
    this.atualizarPendentes();
  }

  carregar(pagina = 1): void {
    this.carregando.set(true);
    this.service.listar(pagina, this.tamanhoPagina(), { canal: CANAL_COMENTARIO_INSTAGRAM, situacao: this.filtro.situacao })
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.carregando.set(false)))
      .subscribe({
        next: resposta => {
          if (!resposta.sucesso || !resposta.dados) { this.toast.erro('Não foi possível carregar as respostas.'); return; }
          this.itens.set(resposta.dados.dados);
          this.paginaAtual.set(resposta.dados.paginaAtual);
          this.totalPaginas.set(resposta.dados.totalPaginas);
          this.totalRegistros.set(resposta.dados.totalRegistros);
        },
        error: erro => this.toast.erroServidor(erro, 'Não foi possível carregar as respostas.')
      });
  }

  aplicarFiltros(): void {
    this.carregar(1);
  }

  limparFiltros(): void {
    this.filtro = {};
    this.carregar(1);
  }

  aoMudarTamanhoPagina(tamanho: number): void {
    this.tamanhoPagina.set(tamanho);
    this.carregar(1);
  }

  classeSituacao(situacao: number): string {
    return this.classeBadge[TOM_SITUACAO[situacao as SituacaoInteracao] ?? 'cinza'];
  }

  editavel(item: InteracaoSocial): boolean {
    return this.podeAprovar && [SituacaoInteracao.Nova, SituacaoInteracao.Rascunho, SituacaoInteracao.PrecisaDePessoa, SituacaoInteracao.Falhou].includes(item.situacao);
  }

  textoAtual(item: InteracaoSocial): string {
    return this.edicoes()[item.id] ?? item.respostaTexto ?? '';
  }

  editar(item: InteracaoSocial, texto: string): void {
    this.edicoes.update(atual => ({ ...atual, [item.id]: texto }));
  }

  podeAprovarItem(item: InteracaoSocial): boolean {
    const comTexto = this.textoAtual(item).trim().length > 0;
    return this.podeAprovar && comTexto && (item.situacao === SituacaoInteracao.Rascunho || item.situacao === SituacaoInteracao.Falhou);
  }

  podeResponderManual(item: InteracaoSocial): boolean {
    return this.editavel(item);
  }

  podeIgnorar(item: InteracaoSocial): boolean {
    return this.editavel(item);
  }

  podeReprocessar(item: InteracaoSocial): boolean {
    return this.podeAprovar && item.situacao === SituacaoInteracao.Falhou;
  }

  textoValido(item: InteracaoSocial): boolean {
    const texto = this.textoAtual(item).trim();
    return texto.length > 0 && texto.length <= LIMITE_RESPOSTA;
  }

  async aprovar(item: InteracaoSocial): Promise<void> {
    if (!this.podeAprovarItem(item) || !this.textoValido(item) || this.processando()) return;
    const confirmado = await this.confirm.confirmar('Publicar esta resposta?', 'A resposta aparece publicamente no comentário do Instagram.', { textoConfirmar: 'Publicar' });
    if (!confirmado) return;
    const editado = this.edicoes()[item.id];
    this.executar(item, this.service.aprovar(item.id, editado === undefined ? null : editado.trim()), 'Resposta publicada.');
  }

  async responderManual(item: InteracaoSocial): Promise<void> {
    if (!this.podeResponderManual(item) || !this.textoValido(item) || this.processando()) return;
    const confirmado = await this.confirm.confirmar('Publicar sua resposta?', 'O texto escrito aqui aparece publicamente no comentário do Instagram.', { textoConfirmar: 'Publicar' });
    if (!confirmado) return;
    this.executar(item, this.service.responderManual(item.id, this.textoAtual(item).trim()), 'Resposta publicada.');
  }

  ignorar(item: InteracaoSocial): void {
    if (!this.podeIgnorar(item) || this.processando()) return;
    this.executar(item, this.service.ignorar(item.id), 'Comentário ignorado.');
  }

  reprocessar(item: InteracaoSocial): void {
    if (!this.podeReprocessar(item) || this.processando()) return;
    this.executar(item, this.service.reprocessar(item.id), 'Comentário enviado para nova tentativa.');
  }

  private executar(item: InteracaoSocial, operacao: ReturnType<RespostasSociaisService['ignorar']>, sucesso: string): void {
    this.processando.set(item.id);
    operacao.pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.processando.set(null))).subscribe({
      next: resposta => {
        if (!resposta.sucesso) { this.toast.erro('Não foi possível concluir a ação.'); return; }
        this.edicoes.update(atual => { const { [item.id]: _descartado, ...resto } = atual; return resto; });
        this.toast.sucesso(sucesso);
        this.carregar(this.paginaAtual());
        this.atualizarPendentes();
      },
      error: erro => {
        this.toast.erroServidor(erro, 'Não foi possível concluir a ação.');
        this.carregar(this.paginaAtual());
        this.atualizarPendentes();
      }
    });
  }

  private atualizarPendentes(): void {
    this.service.contarPendentes().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ error: () => undefined });
  }
}
