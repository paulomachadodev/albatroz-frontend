import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { finalize } from 'rxjs';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { CampoHintComponent } from '../../../../../shared/components/campo-hint/campo-hint.component';
import { PT_TOGGLE } from '../../../../../shared/utils/pt-toggle';
import {
  CANAL_COMENTARIO_FACEBOOK, CANAL_DIRECT_INSTAGRAM, CANAL_MESSENGER, ConexaoRespostasSociais, DestinoCompra, OPCOES_DESTINO_COMPRA, RespostaSocialConfig, RespostaSocialConfigRequisicao,
  ehCanalConversa, ehCanalFacebook, localConversaCanal, nomeRedeCanal
} from '../../../../respostas-sociais/models/respostas-sociais.model';
import { RespostasSociaisService } from '../../../../respostas-sociais/services/respostas-sociais.service';
import { CLASSE_BADGE } from './badge-estado';

const TEXTO_PADRAO_ERRO = 'Não foi possível salvar a configuração.';

@Component({
  selector: 'app-resposta-social-canal-cartao',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ToggleSwitchModule, CampoHintComponent],
  templateUrl: './resposta-social-canal-cartao.component.html',
  host: { class: 'block', '(input)': 'registrarAlteracao()', '(change)': 'registrarAlteracao()' }
})
export class RespostaSocialCanalCartaoComponent {
  private readonly service = inject(RespostasSociaisService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly canal = input.required<number>();
  readonly titulo = input.required<string>();
  readonly descricao = input.required<string>();
  readonly config = input<RespostaSocialConfig | null>(null);
  readonly conexao = input<ConexaoRespostasSociais | null>(null);
  readonly podeEditar = input(false);

  readonly salvou = output<RespostaSocialConfig>();
  readonly recarregar = output<void>();
  readonly alteracao = output<boolean>();

  readonly togglePt = PT_TOGGLE;
  readonly classeBadge = CLASSE_BADGE;
  readonly opcoesDestino = OPCOES_DESTINO_COMPRA;
  readonly salvando = signal(false);
  readonly erroSalvar = signal<string | null>(null);
  readonly conflito = signal(false);

  readonly ehConversa = computed(() => ehCanalConversa(this.canal()));
  readonly ehFacebook = computed(() => ehCanalFacebook(this.canal()));
  readonly nomeRede = computed(() => nomeRedeCanal(this.canal()));
  readonly localConversa = computed(() => localConversaCanal(this.canal()));
  readonly mostrarSelo = computed(() => this.canal() !== 1);
  readonly paginaPendente = computed(() => {
    const atual = this.conexao();
    return this.ehFacebook() && !!atual && !atual.paginaSelecionada;
  });
  readonly escoposFaltando = computed(() => {
    const atual = this.conexao();
    if (!atual) return [];
    switch (this.canal()) {
      case CANAL_DIRECT_INSTAGRAM: return atual.escoposFaltandoMensagens;
      case CANAL_COMENTARIO_FACEBOOK: return atual.escoposFaltandoComentariosFacebook;
      case CANAL_MESSENGER: return atual.escoposFaltandoMessenger;
      default: return atual.escoposFaltando;
    }
  });
  readonly podeResponder = computed(() => {
    const atual = this.conexao();
    if (!atual) return false;
    switch (this.canal()) {
      case CANAL_DIRECT_INSTAGRAM: return atual.podeResponderMensagens;
      case CANAL_COMENTARIO_FACEBOOK: return atual.paginaSelecionada && atual.podeResponderComentariosFacebook;
      case CANAL_MESSENGER: return atual.paginaSelecionada && atual.podeResponderMessenger;
      default: return atual.podeResponderComentarios;
    }
  });
  readonly avisoReconectar = computed(() => {
    const atual = this.conexao();
    if (!atual || this.canal() === 1 || this.paginaPendente()) return false;
    if (this.ehFacebook()) return !this.podeResponder() || this.escoposFaltando().length > 0;
    return atual.conectada && (!atual.podeResponderMensagens || atual.escoposFaltandoMensagens.length > 0);
  });
  readonly selo = computed(() => {
    const atual = this.conexao();
    if (this.ehFacebook()) {
      if (!atual || !atual.paginaSelecionada) return { tom: 'amarelo' as const, texto: 'Página não selecionada' };
      return this.podeResponder() ? { tom: 'verde' as const, texto: 'Pronto para responder' } : { tom: 'amarelo' as const, texto: 'Falta permissão' };
    }
    if (!atual || !atual.conectada) return { tom: 'amarelo' as const, texto: 'Não conectado' };
    return this.podeResponder() ? { tom: 'verde' as const, texto: 'Pronto para responder' } : { tom: 'amarelo' as const, texto: 'Falta permissão' };
  });
  readonly textoPublicar = computed(() => this.ehConversa()
    ? `Desligado, toda resposta espera a aprovação de uma pessoa na fila antes de ser enviada no ${this.localConversa()}.`
    : `Desligado, toda resposta espera a aprovação de uma pessoa na fila antes de aparecer no ${this.nomeRede()}.`);
  readonly textoPausa = computed(() => this.canal() === CANAL_MESSENGER
    ? 'Quando alguém da equipe responde pela Página no Facebook, a IA fica quieta nessa conversa por esse tempo.'
    : 'Quando alguém da equipe responde pelo app do Instagram, a IA fica quieta nessa conversa por esse tempo.');

  readonly form = this.fb.nonNullable.group({
    ativo: [false],
    publicarSemAprovacao: [false],
    responderElogios: [false],
    ocultarSpam: [{ value: false, disabled: true }],
    usarPrimeiroNome: [true],
    usarEmojis: [false],
    destinoCompra: [DestinoCompra.Alternar as number],
    bioComLink: [false],
    esperaRespostaSeg: [30, [Validators.required, Validators.min(0), Validators.max(3600)]],
    pausaHumanoMin: [60, [Validators.required, Validators.min(1), Validators.max(1440)]],
    tamanhoMaximo: [300, [Validators.required, Validators.min(40), Validators.max(1000)]],
    tom: ['', [Validators.maxLength(300)]],
    assinatura: ['', [Validators.maxLength(100)]],
    palavrasBloqueadas: [''],
    instrucoes: ['', [Validators.maxLength(4000)]]
  });

  private ocultarSpamSalvo = false;
  private respostaElogiosSalvo = false;

  constructor() {
    effect(() => {
      const dados = this.config();
      const editar = this.podeEditar();
      if (dados) this.aplicar(dados, editar);
    });
  }

  registrarAlteracao(): void {
    if (this.podeEditar()) this.alteracao.emit(true);
  }

  private aplicar(dados: RespostaSocialConfig, editar: boolean): void {
    this.ocultarSpamSalvo = dados.ocultarSpam;
    this.respostaElogiosSalvo = dados.responderElogios;
    this.form.reset({
      ativo: dados.ativo,
      publicarSemAprovacao: dados.publicarSemAprovacao,
      responderElogios: dados.responderElogios,
      ocultarSpam: dados.ocultarSpam,
      usarPrimeiroNome: dados.usarPrimeiroNome,
      usarEmojis: dados.usarEmojis,
      destinoCompra: dados.destinoCompra,
      bioComLink: dados.bioComLink,
      esperaRespostaSeg: dados.esperaRespostaSeg,
      pausaHumanoMin: dados.pausaHumanoMin,
      tamanhoMaximo: dados.tamanhoMaximo,
      tom: dados.tom ?? '',
      assinatura: dados.assinatura ?? '',
      palavrasBloqueadas: dados.palavrasBloqueadas ?? '',
      instrucoes: dados.instrucoes ?? ''
    }, { emitEvent: false });
    if (editar) this.form.enable({ emitEvent: false });
    else this.form.disable({ emitEvent: false });
    this.form.controls.ocultarSpam.disable({ emitEvent: false });
    this.erroSalvar.set(null);
    this.conflito.set(false);
    this.alteracao.emit(false);
  }

  salvar(): void {
    this.form.markAllAsTouched();
    const atual = this.config();
    if (!atual || !this.podeEditar() || this.salvando() || this.form.invalid) return;
    const v = this.form.getRawValue();
    const requisicao: RespostaSocialConfigRequisicao = {
      ativo: v.ativo,
      publicarSemAprovacao: v.publicarSemAprovacao,
      responderElogios: this.ehConversa() ? this.respostaElogiosSalvo : v.responderElogios,
      ocultarSpam: this.ocultarSpamSalvo,
      usarPrimeiroNome: v.usarPrimeiroNome,
      usarEmojis: v.usarEmojis,
      destinoCompra: v.destinoCompra,
      bioComLink: v.bioComLink,
      esperaRespostaSeg: v.esperaRespostaSeg,
      pausaHumanoMin: this.ehConversa() ? v.pausaHumanoMin : atual.pausaHumanoMin,
      tamanhoMaximo: v.tamanhoMaximo,
      tom: v.tom.trim() || null,
      assinatura: v.assinatura.trim() || null,
      palavrasBloqueadas: v.palavrasBloqueadas.trim() || null,
      instrucoes: v.instrucoes.trim() || null,
      versaoEsperada: atual.existe ? atual.versao : null
    };
    this.salvando.set(true);
    this.erroSalvar.set(null);
    this.service.salvarConfig(this.canal(), requisicao).pipe(finalize(() => this.salvando.set(false))).subscribe({
      next: resposta => {
        if (!resposta.sucesso || !resposta.dados) { this.erroSalvar.set(TEXTO_PADRAO_ERRO); return; }
        this.toast.sucesso('Configuração salva.');
        this.salvou.emit(resposta.dados);
      },
      error: erro => {
        this.erroSalvar.set(this.toast.mensagemServidor(erro, TEXTO_PADRAO_ERRO));
        this.conflito.set((erro as { status?: number }).status === 409);
      }
    });
  }
}
