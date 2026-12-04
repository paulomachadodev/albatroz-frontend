import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, finalize, takeUntil } from 'rxjs';
import { SelectModule } from 'primeng/select';
import { AuthService } from '../../../../../core/auth/auth.service';
import { ConfirmService } from '../../../../../core/feedback/confirm.service';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { Resultado } from '../../../../../core/models';
import { ALVO_WEBHOOK_META, AlvoWebhookMeta, OPCOES_ALVO_WEBHOOK_META, TAMANHO_MAXIMO_ENDERECO_WEBHOOK, WhatsappMetaWebhook, validarEnderecoWebhook } from '../../models/whatsapp-meta.model';
import { PERFIL_SELECT_PT } from '../../../../../shared/utils/pt-select';
import { WhatsappMetaService } from '../../services/whatsapp-meta.service';
import { ConfiguracaoFormularioBase } from './configuracao-formulario.base';
import { mensagemDaFalha } from './whatsapp-meta-saude.component';

const AVISO_ALTERACAO = 'Alterar o endereço do webhook pode parar o recebimento de mensagens se o endereço estiver errado.';

function enderecoValido(controle: AbstractControl): ValidationErrors | null {
  const mensagem = validarEnderecoWebhook(String(controle.value ?? ''));
  return mensagem ? { endereco: mensagem } : null;
}

@Component({
  selector: 'app-whatsapp-meta-webhook', standalone: true,
  imports: [ReactiveFormsModule, SelectModule],
  templateUrl: './whatsapp-meta-webhook.component.html', host: { class: 'block' }
})
export class WhatsappMetaWebhookComponent extends ConfiguracaoFormularioBase implements OnInit {
  private readonly service = inject(WhatsappMetaService);
  private readonly auth = inject(AuthService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  protected override permissaoEdicao = 'whatsapp_meta:editar';

  readonly selectPt = PERFIL_SELECT_PT;
  readonly opcoesAlvo = OPCOES_ALVO_WEBHOOK_META;
  readonly alvoConta = ALVO_WEBHOOK_META.Conta;
  readonly alvoNumero = ALVO_WEBHOOK_META.Numero;
  readonly tamanhoMaximo = TAMANHO_MAXIMO_ENDERECO_WEBHOOK;
  readonly carregando = signal(true);
  readonly processando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly webhook = signal<WhatsappMetaWebhook | null>(null);
  readonly podeAdministrar = computed(() => this.contextoValido() && this.auth.temPermissao('whatsapp_meta:administrar'));
  readonly form = this.fb.nonNullable.group({
    alvo: [ALVO_WEBHOOK_META.Conta as AlvoWebhookMeta],
    endereco: ['', [enderecoValido]]
  });

  override registrarAlteracao(): void {}

  ngOnInit(): void {
    this.carregar();
  }

  mensagemEndereco(): string | null {
    const controle = this.form.controls.endereco;
    if (!controle.touched || !controle.errors) return null;
    return controle.errors['endereco'] as string;
  }

  usarSugerido(): void {
    const sugerido = this.webhook()?.enderecoSugerido;
    if (!sugerido) return;
    this.form.controls.endereco.setValue(sugerido);
    this.form.controls.endereco.markAsTouched();
  }

  async copiarSugerido(): Promise<void> {
    const sugerido = this.webhook()?.enderecoSugerido;
    if (!sugerido) return;
    try {
      await navigator.clipboard.writeText(sugerido);
      this.toast.sucesso('Endereço copiado.');
    } catch {
      this.toast.erro('Não foi possível copiar. Selecione o texto e copie.');
    }
  }

  assinar(): void {
    if (!this.podeEditar() || this.processando() || this.webhook()?.assinado) return;
    this.executar(this.service.assinarWebhook(), 'Aplicativo assinado.', 'Não foi possível assinar o aplicativo.');
  }

  async alterar(): Promise<void> {
    this.form.markAllAsTouched();
    if (!this.podeAdministrar() || this.processando() || this.form.invalid) return;
    const { alvo, endereco } = this.form.getRawValue();
    const confirmado = await this.confirm.confirmar('Alterar o endereço do webhook?', AVISO_ALTERACAO, { textoConfirmar: 'Alterar' });
    if (!confirmado || !this.podeAdministrar() || this.processando()) return;
    this.executar(this.service.alterarEnderecoWebhook({ alvo, endereco: endereco.trim(), confirmacao: true }), 'Endereço alterado.', 'Não foi possível alterar o endereço.', () => this.form.controls.endereco.reset(''));
  }

  async remover(alvo: AlvoWebhookMeta): Promise<void> {
    if (!this.podeAdministrar() || this.processando()) return;
    const confirmado = await this.confirm.confirmar('Remover o endereço?', 'O webhook volta a usar o endereço do aplicativo no painel da Meta. ' + AVISO_ALTERACAO, { textoConfirmar: 'Remover' });
    if (!confirmado || !this.podeAdministrar() || this.processando()) return;
    this.executar(this.service.removerEnderecoWebhook(alvo), 'Endereço removido.', 'Não foi possível remover o endereço.');
  }

  private carregar(): void {
    this.service.obterWebhook().pipe(
      takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef), finalize(() => this.carregando.set(false))
    ).subscribe({
      next: resposta => {
        if (!resposta.sucesso || !resposta.dados) { this.erro.set(mensagemDaFalha(resposta, 'Não foi possível carregar o webhook.')); return; }
        this.erro.set(null);
        this.webhook.set(resposta.dados);
      },
      error: erro => this.erro.set(this.toast.mensagemServidor(erro, 'Não foi possível carregar o webhook.'))
    });
  }

  private executar(chamada: Observable<Resultado<null>>, sucesso: string, falha: string, aoConcluir?: () => void): void {
    this.processando.set(true);
    chamada.pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef), finalize(() => this.processando.set(false))).subscribe({
      next: resposta => {
        if (!resposta.sucesso) { this.toast.erro(mensagemDaFalha(resposta, falha)); return; }
        aoConcluir?.();
        this.toast.sucesso(sucesso);
        this.carregar();
      },
      error: erro => this.toast.erroServidor(erro, falha)
    });
  }
}
