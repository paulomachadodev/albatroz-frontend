import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, takeUntil } from 'rxjs';
import { InputTextModule } from 'primeng/inputtext';
import { AuthService } from '../../../../../core/auth/auth.service';
import { ConfirmService } from '../../../../../core/feedback/confirm.service';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { BreadcrumbComponent } from '../../../../../shared/components/breadcrumb/breadcrumb.component';
import { CampoMascaraComponent } from '../../../../../shared/components/campo-mascara/campo-mascara.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { CabecalhoConfiguracaoComponent } from '../../../../../shared/components/cabecalho-configuracao/cabecalho-configuracao.component';
import { WhatsappMetaConexao, apresentarWhatsappMeta } from '../../models/whatsapp-meta.model';
import { normalizarTelefoneBloqueio } from '../../models/waha.model';
import { WhatsappMetaService } from '../../services/whatsapp-meta.service';
import { AbasMetaComponent } from './abas-meta.component';
import { WhatsappMetaSaudeComponent } from './whatsapp-meta-saude.component';
import { WhatsappMetaWebhookComponent } from './whatsapp-meta-webhook.component';
import { ConfiguracaoFormularioBase } from './configuracao-formulario.base';

export type AbaWhatsappMeta = 'conexao' | 'saude' | 'webhook';

const PADRAO_NUMEROS = /^\d{5,30}$/;
const PADRAO_SEM_ESPACO = /^\S+$/;

@Component({
  selector: 'app-configuracao-whatsapp-meta', standalone: true,
  imports: [ReactiveFormsModule, RouterLink, DatePipe, InputTextModule, BreadcrumbComponent, CabecalhoConfiguracaoComponent, ModalComponent, CampoMascaraComponent, AbasMetaComponent, WhatsappMetaSaudeComponent, WhatsappMetaWebhookComponent],
  templateUrl: './whatsapp-meta-configuracao.component.html', host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class WhatsappMetaConfiguracaoComponent extends ConfiguracaoFormularioBase implements OnInit {
  private readonly service = inject(WhatsappMetaService);
  private readonly auth = inject(AuthService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  protected override permissaoEdicao = 'whatsapp_meta:editar';

  readonly aba = signal<AbaWhatsappMeta>('conexao');
  readonly carregando = signal(true);
  readonly processando = signal(false);
  readonly conexao = signal<WhatsappMetaConexao | null>(null);
  readonly modalTeste = signal(false);
  readonly apresentacao = computed(() => apresentarWhatsappMeta(this.conexao()));
  readonly configurada = computed(() => this.conexao()?.configurada === true);
  readonly podeExcluir = computed(() => this.contextoValido() && this.auth.temPermissao('whatsapp_meta:excluir'));

  readonly form = this.fb.nonNullable.group({
    wabaId: ['', [Validators.required, Validators.pattern(PADRAO_NUMEROS)]],
    phoneNumberId: ['', [Validators.required, Validators.pattern(PADRAO_NUMEROS)]],
    tokenAcesso: ['', [Validators.minLength(20), Validators.maxLength(512), Validators.pattern(PADRAO_SEM_ESPACO)]],
    tokenVerificacao: ['', [Validators.minLength(8), Validators.maxLength(64), Validators.pattern(PADRAO_SEM_ESPACO)]]
  });
  readonly formTeste = this.fb.nonNullable.group({ telefone: ['', [Validators.required, Validators.minLength(10)]] });

  constructor() {
    super();
    effect(() => {
      if (!this.contextoValido()) {
        this.limparSegredos();
        this.conexao.set(null);
      }
    });
    this.destroyRef.onDestroy(() => this.limparSegredos());
  }

  ngOnInit(): void {
    this.service.obterConexao().pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef), finalize(() => this.carregando.set(false))).subscribe({
      next: resposta => {
        if (!resposta.sucesso || !resposta.dados) { this.toast.erro('Não foi possível carregar a conexão do WhatsApp.'); return; }
        this.aplicarConexao(resposta.dados);
      },
      error: erro => this.toast.erroServidor(erro, 'Não foi possível carregar a conexão do WhatsApp.')
    });
  }

  trocarAba(aba: AbaWhatsappMeta): void {
    this.aba.set(aba);
  }

  rotuloSegredo(rotulo: string, final: string | null | undefined): string {
    return this.configurada() ? `${rotulo} (deixe em branco para manter)` : rotulo;
  }

  placeholderSegredo(final: string | null | undefined): string {
    return this.configurada() ? `••••${final ?? ''}` : '';
  }

  salvar(): void {
    this.form.markAllAsTouched();
    if (!this.podeEditar() || this.processando() || this.form.invalid) return;
    const valores = this.form.getRawValue();
    if (!this.configurada() && (!valores.tokenAcesso.trim() || !valores.tokenVerificacao.trim())) {
      this.toast.erro('Informe o token de acesso e o token de verificação.');
      return;
    }
    this.processando.set(true);
    this.service.salvarConexao({
      wabaId: valores.wabaId.trim(), phoneNumberId: valores.phoneNumberId.trim(),
      tokenAcesso: valores.tokenAcesso.trim() || null, tokenVerificacao: valores.tokenVerificacao.trim() || null, versaoEsperada: this.conexao()?.versao ?? null
    }).pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef), finalize(() => this.processando.set(false))).subscribe({
      next: resposta => {
        this.limparSegredos();
        if (!resposta.sucesso || !resposta.dados) { this.toast.erro('Não foi possível validar e salvar a conexão.'); return; }
        this.aplicarConexao(resposta.dados);
        this.toast.sucesso('Conexão validada e salva.');
      },
      error: erro => { this.limparSegredos(); this.toast.erroServidor(erro, 'Não foi possível validar e salvar a conexão.'); }
    });
  }

  testar(): void {
    if (!this.podeEditar() || this.processando() || !this.configurada()) return;
    this.processando.set(true);
    this.service.testarConexao().pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef), finalize(() => this.processando.set(false))).subscribe({
      next: resposta => {
        if (!resposta.sucesso || !resposta.dados) { this.toast.erro('Não foi possível testar a conexão.'); return; }
        this.conexao.set(resposta.dados);
        if (resposta.dados.situacao === 1) this.toast.sucesso('A Meta aceitou a conexão.');
        else this.toast.erro('A Meta recusou a conexão. Veja o motivo no topo da tela.');
      },
      error: erro => this.toast.erroServidor(erro, 'Não foi possível testar a conexão.')
    });
  }

  abrirTeste(): void {
    if (!this.podeEditar() || !this.configurada()) return;
    this.formTeste.reset({ telefone: '' });
    this.modalTeste.set(true);
  }

  fecharTeste(): void {
    this.modalTeste.set(false);
    this.formTeste.reset({ telefone: '' });
  }

  enviarTeste(): void {
    this.formTeste.markAllAsTouched();
    if (!this.podeEditar() || this.processando() || this.formTeste.invalid) return;
    this.processando.set(true);
    this.service.enviarMensagemTeste(normalizarTelefoneBloqueio(this.formTeste.getRawValue().telefone)).pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef), finalize(() => this.processando.set(false))).subscribe({
      next: resposta => {
        if (!resposta.sucesso || !resposta.dados) { this.toast.erro('Não foi possível enviar a mensagem de teste.'); return; }
        this.fecharTeste();
        this.toast.sucesso('Mensagem de teste enviada. Confira o celular.');
      },
      error: erro => this.toast.erroServidor(erro, 'Não foi possível enviar a mensagem de teste.')
    });
  }

  async remover(): Promise<void> {
    if (!this.podeExcluir() || this.processando()) return;
    const confirmado = await this.confirm.confirmar('Remover a conexão?', 'Os dados e as chaves salvas são apagados. A conexão do WAHA não muda.', { textoConfirmar: 'Remover' });
    if (!confirmado || !this.podeExcluir() || this.processando()) return;
    this.processando.set(true);
    this.service.removerConexao().pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef), finalize(() => this.processando.set(false))).subscribe({
      next: resposta => {
        if (!resposta.sucesso) { this.toast.erro('Não foi possível remover a conexão.'); return; }
        this.aplicarConexao({ configurada: false, aplicativoConfigurado: this.conexao()?.aplicativoConfigurado ?? false, wabaId: null, phoneNumberId: null, tokenAcessoFinal: null, tokenVerificacaoFinal: null, situacao: 0, numeroExibicao: null, nomeVerificado: null, qualidade: 0, validadaEm: null, ultimoErro: null, versao: null });
        this.toast.sucesso('Conexão removida.');
      },
      error: erro => this.toast.erroServidor(erro, 'Não foi possível remover a conexão.')
    });
  }

  private aplicarConexao(dados: WhatsappMetaConexao): void {
    this.conexao.set(dados);
    this.form.reset({ wabaId: dados.wabaId ?? '', phoneNumberId: dados.phoneNumberId ?? '', tokenAcesso: '', tokenVerificacao: '' });
    this.marcarSalvo();
  }

  private limparSegredos(): void {
    this.form.controls.tokenAcesso.reset('');
    this.form.controls.tokenVerificacao.reset('');
  }
}
