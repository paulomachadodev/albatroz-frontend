import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { finalize, forkJoin, of, catchError, takeUntil } from 'rxjs';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { BreadcrumbComponent } from '../../../../../shared/components/breadcrumb/breadcrumb.component';
import { CabecalhoConfiguracaoComponent } from '../../../../../shared/components/cabecalho-configuracao/cabecalho-configuracao.component';
import { CampoHintComponent } from '../../../../../shared/components/campo-hint/campo-hint.component';
import { CampoMascaraComponent } from '../../../../../shared/components/campo-mascara/campo-mascara.component';
import { PT_TOGGLE } from '../../../../../shared/utils/pt-toggle';
import {
  CANAL_COMENTARIO_INSTAGRAM, ConexaoRespostasSociais, DestinoCompra, OPCOES_DESTINO_COMPRA, RespostaSocialConfig,
  RespostaSocialConfigRequisicao, TesteRespostaResultado, rotuloIntencao
} from '../../../../respostas-sociais/models/respostas-sociais.model';
import { RespostasSociaisService } from '../../../../respostas-sociais/services/respostas-sociais.service';
import { CLASSE_BADGE } from './badge-estado';
import { ConfiguracaoFormularioBase } from './configuracao-formulario.base';

const TEXTO_PADRAO_ERRO = 'Não foi possível salvar a configuração.';

@Component({
  selector: 'app-respostas-sociais-configuracao',
  standalone: true,
  imports: [DatePipe, FormsModule, ReactiveFormsModule, RouterLink, ToggleSwitchModule, BreadcrumbComponent, CabecalhoConfiguracaoComponent, CampoHintComponent, CampoMascaraComponent],
  templateUrl: './respostas-sociais-configuracao.component.html',
  host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class RespostasSociaisConfiguracaoComponent extends ConfiguracaoFormularioBase implements OnInit {
  private readonly service = inject(RespostasSociaisService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  protected override permissaoEdicao = 'respostas_sociais:configurar';

  readonly togglePt = PT_TOGGLE;
  readonly classeBadge = CLASSE_BADGE;
  readonly opcoesDestino = OPCOES_DESTINO_COMPRA;
  readonly rotuloIntencao = rotuloIntencao;
  readonly carregando = signal(true);
  readonly salvando = signal(false);
  readonly assinando = signal(false);
  readonly testando = signal(false);
  readonly config = signal<RespostaSocialConfig | null>(null);
  readonly conexao = signal<ConexaoRespostasSociais | null>(null);
  readonly erroSalvar = signal<string | null>(null);
  readonly conflito = signal(false);
  readonly resultadoTeste = signal<TesteRespostaResultado | null>(null);
  readonly erroTeste = signal<string | null>(null);
  readonly precisaReconectar = computed(() => {
    const atual = this.conexao();
    return !!atual && (!atual.conectada || !atual.podeResponderComentarios || atual.escoposFaltando.length > 0);
  });

  readonly form = this.fb.nonNullable.group({
    ativo: [false],
    publicarSemAprovacao: [false],
    responderElogios: [false],
    ocultarSpam: [{ value: false, disabled: true }],
    usarPrimeiroNome: [true],
    usarEmojis: [false],
    destinoCompra: [DestinoCompra.Alternar as number],
    bioComLink: [false],
    telefoneCitado: [''],
    siteCitado: ['', [Validators.maxLength(200)]],
    esperaRespostaSeg: [30, [Validators.required, Validators.min(0), Validators.max(3600)]],
    tamanhoMaximo: [300, [Validators.required, Validators.min(40), Validators.max(1000)]],
    tom: ['', [Validators.maxLength(300)]],
    assinatura: ['', [Validators.maxLength(100)]],
    palavrasBloqueadas: [''],
    instrucoes: ['', [Validators.maxLength(4000)]]
  });

  readonly teste = this.fb.nonNullable.group({
    texto: ['', [Validators.required, Validators.maxLength(2200)]],
    nomeAutor: ['', [Validators.maxLength(120)]]
  });

  private pausaHumanoMin = 0;
  private ocultarSpamSalvo = false;

  get mostraTelefone(): boolean {
    return this.form.controls.destinoCompra.value !== DestinoCompra.Site;
  }

  get mostraSite(): boolean {
    return this.form.controls.destinoCompra.value !== DestinoCompra.WhatsApp;
  }

  ngOnInit(): void {
    this.carregarTudo();
  }

  protected override recarregarDados(): void {
    this.carregarTudo();
  }

  private carregarTudo(): void {
    this.carregando.set(true);
    forkJoin({
      config: this.service.obterConfig(CANAL_COMENTARIO_INSTAGRAM).pipe(catchError(erro => { this.toast.erroServidor(erro, 'Não foi possível carregar a configuração.'); return of(null); })),
      conexao: this.service.obterConexao().pipe(catchError(erro => { this.toast.erroServidor(erro, 'Não foi possível carregar a conexão.'); return of(null); }))
    }).pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef), finalize(() => this.carregando.set(false))).subscribe(({ config, conexao }) => {
      if (config?.sucesso && config.dados) this.aplicar(config.dados);
      if (conexao?.sucesso && conexao.dados) this.conexao.set(conexao.dados);
    });
  }

  private aplicar(dados: RespostaSocialConfig): void {
    this.config.set(dados);
    this.pausaHumanoMin = dados.pausaHumanoMin;
    this.ocultarSpamSalvo = dados.ocultarSpam;
    this.form.reset({
      ativo: dados.ativo,
      publicarSemAprovacao: dados.publicarSemAprovacao,
      responderElogios: dados.responderElogios,
      ocultarSpam: dados.ocultarSpam,
      usarPrimeiroNome: dados.usarPrimeiroNome,
      usarEmojis: dados.usarEmojis,
      destinoCompra: dados.destinoCompra,
      bioComLink: dados.bioComLink,
      telefoneCitado: dados.telefoneCitado ?? '',
      siteCitado: dados.siteCitado ?? '',
      esperaRespostaSeg: dados.esperaRespostaSeg,
      tamanhoMaximo: dados.tamanhoMaximo,
      tom: dados.tom ?? '',
      assinatura: dados.assinatura ?? '',
      palavrasBloqueadas: dados.palavrasBloqueadas ?? '',
      instrucoes: dados.instrucoes ?? ''
    });
    if (!this.podeEditar()) this.form.disable({ emitEvent: false });
    this.erroSalvar.set(null);
    this.conflito.set(false);
    this.marcarSalvo();
  }

  salvar(): void {
    this.form.markAllAsTouched();
    const atual = this.config();
    if (!atual || !this.podeEditar() || this.salvando() || this.form.invalid) return;
    const v = this.form.getRawValue();
    const requisicao: RespostaSocialConfigRequisicao = {
      ativo: v.ativo,
      publicarSemAprovacao: v.publicarSemAprovacao,
      responderElogios: v.responderElogios,
      ocultarSpam: this.ocultarSpamSalvo,
      usarPrimeiroNome: v.usarPrimeiroNome,
      usarEmojis: v.usarEmojis,
      destinoCompra: v.destinoCompra,
      bioComLink: v.bioComLink,
      telefoneCitado: v.telefoneCitado.trim() || null,
      siteCitado: v.siteCitado.trim() || null,
      esperaRespostaSeg: v.esperaRespostaSeg,
      pausaHumanoMin: this.pausaHumanoMin,
      tamanhoMaximo: v.tamanhoMaximo,
      tom: v.tom.trim() || null,
      assinatura: v.assinatura.trim() || null,
      palavrasBloqueadas: v.palavrasBloqueadas.trim() || null,
      instrucoes: v.instrucoes.trim() || null,
      versaoEsperada: atual.existe ? atual.versao : null
    };
    this.salvando.set(true);
    this.erroSalvar.set(null);
    this.service.salvarConfig(CANAL_COMENTARIO_INSTAGRAM, requisicao)
      .pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef), finalize(() => this.salvando.set(false))).subscribe({
        next: resposta => {
          if (!resposta.sucesso || !resposta.dados) { this.erroSalvar.set(TEXTO_PADRAO_ERRO); return; }
          this.aplicar(resposta.dados);
          this.toast.sucesso('Configuração salva.');
        },
        error: erro => {
          this.erroSalvar.set(this.toast.mensagemServidor(erro, TEXTO_PADRAO_ERRO));
          this.conflito.set((erro as { status?: number }).status === 409);
        }
      });
  }

  recarregar(): void {
    this.carregarTudo();
  }

  assinarWebhook(): void {
    if (!this.podeEditar() || this.assinando()) return;
    this.assinando.set(true);
    this.service.assinarWebhook().pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef), finalize(() => this.assinando.set(false))).subscribe({
      next: resposta => resposta.sucesso === false ? this.toast.erro('Não foi possível assinar o webhook.') : this.toast.sucesso('Webhook assinado.'),
      error: erro => this.toast.erroServidor(erro, 'Não foi possível assinar o webhook.')
    });
  }

  async copiar(valor: string | null, nome: string): Promise<void> {
    if (!valor) return;
    try {
      await navigator.clipboard.writeText(valor);
      this.toast.sucesso(`${nome} copiado.`);
    } catch {
      this.toast.erro(`Não foi possível copiar. Selecione o texto e copie à mão.`);
    }
  }

  testar(): void {
    this.teste.markAllAsTouched();
    if (!this.podeEditar() || this.testando() || this.teste.invalid) return;
    const v = this.teste.getRawValue();
    this.testando.set(true);
    this.erroTeste.set(null);
    this.resultadoTeste.set(null);
    this.service.testar({ canal: CANAL_COMENTARIO_INSTAGRAM, texto: v.texto.trim(), nomeAutor: v.nomeAutor.trim() || null })
      .pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef), finalize(() => this.testando.set(false))).subscribe({
        next: resposta => {
          if (!resposta.sucesso || !resposta.dados) { this.erroTeste.set('Não foi possível testar agora.'); return; }
          this.resultadoTeste.set(resposta.dados);
        },
        error: erro => this.erroTeste.set(this.toast.mensagemServidor(erro, 'Não foi possível testar agora.'))
      });
  }
}
