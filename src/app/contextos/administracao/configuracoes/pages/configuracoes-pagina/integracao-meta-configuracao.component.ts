import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, takeUntil } from 'rxjs';
import { InputTextModule } from 'primeng/inputtext';
import { AuthService } from '../../../../../core/auth/auth.service';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { BreadcrumbComponent } from '../../../../../shared/components/breadcrumb/breadcrumb.component';
import { BtnIconeComponent } from '../../../../../shared/components/btn-icone/btn-icone.component';
import { CampoHintComponent } from '../../../../../shared/components/campo-hint/campo-hint.component';
import { PageHeaderComponent } from '../../../../../shared/components/page-header/page-header.component';
import { AplicativoMeta, ConexaoSocial, SITUACOES_CONEXAO } from '../../models/conexao-meta.model';
import { WhatsappMetaConexao, apresentarWhatsappMeta } from '../../models/whatsapp-meta.model';
import { ConexaoMetaService } from '../../services/conexao-meta.service';
import { WhatsappMetaService } from '../../services/whatsapp-meta.service';
import { AbasMetaComponent } from './abas-meta.component';
import { CLASSE_BADGE, TomBadge } from './badge-estado';
import { ConfiguracaoFormularioBase } from './configuracao-formulario.base';

export interface ResumoConexaoMeta {
  nome: string;
  estado: string;
  conectado: boolean;
  tom: TomBadge;
  rota: string;
}

function tomConexaoSocial(situacao: number | undefined): TomBadge {
  if (situacao === 1) return 'verde';
  if (situacao === 2) return 'amarelo';
  if (situacao === undefined) return 'cinza';
  return 'vermelho';
}

@Component({
  selector: 'app-configuracao-integracao-meta', standalone: true,
  imports: [ReactiveFormsModule, RouterLink, InputTextModule, BreadcrumbComponent, PageHeaderComponent, AbasMetaComponent, BtnIconeComponent, CampoHintComponent],
  templateUrl: './integracao-meta-configuracao.component.html', host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class IntegracaoMetaConfiguracaoComponent extends ConfiguracaoFormularioBase implements OnInit {
  private readonly social = inject(ConexaoMetaService);
  private readonly whatsappService = inject(WhatsappMetaService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  protected override permissaoEdicao = 'integracoes_sociais:editar';

  readonly classeBadge = CLASSE_BADGE;
  readonly carregando = signal(true);
  readonly processando = signal(false);
  readonly aplicativo = signal<AplicativoMeta | null>(null);
  readonly conexaoSocial = signal<ConexaoSocial | null>(null);
  readonly conexaoWhatsapp = signal<WhatsappMetaConexao | null>(null);
  readonly verSocial = computed(() => this.contextoValido() && this.auth.temPermissao('integracoes_sociais:ler'));
  readonly verWhatsapp = computed(() => this.contextoValido() && this.auth.temPermissao('whatsapp_meta:ler'));
  readonly configurado = computed(() => this.aplicativo()?.configurado === true);
  readonly habilitado = computed(() => this.aplicativo()?.habilitado !== false);
  readonly conexoes = computed<ResumoConexaoMeta[]>(() => {
    const lista: ResumoConexaoMeta[] = [];
    if (this.verSocial()) {
      const conexao = this.conexaoSocial();
      lista.push({ nome: 'Facebook e Instagram', estado: conexao ? SITUACOES_CONEXAO[conexao.situacao] : 'Não conectado', conectado: conexao?.situacao === 1, tom: tomConexaoSocial(conexao?.situacao), rota: '/configuracoes/redes-sociais' });
    }
    if (this.verWhatsapp()) {
      const apresentacao = apresentarWhatsappMeta(this.conexaoWhatsapp());
      lista.push({ nome: 'WhatsApp (API oficial)', estado: this.conexaoWhatsapp()?.configurada ? apresentacao.titulo : 'Não conectado', conectado: apresentacao.cor === 'verde', tom: this.conexaoWhatsapp()?.configurada ? apresentacao.cor : 'cinza', rota: '/configuracoes/whatsapp-meta' });
    }
    return lista;
  });

  readonly form = this.fb.nonNullable.group({
    appId: ['', [Validators.required, Validators.pattern(/^[0-9]{5,30}$/)]],
    appSecret: ['', [Validators.pattern(/^([A-Za-z0-9_-]{16,128})?$/)]]
  });

  constructor() {
    super();
    effect(() => {
      if (!this.contextoValido()) {
        this.form.controls.appSecret.reset('');
        this.aplicativo.set(null);
        this.conexaoSocial.set(null);
        this.conexaoWhatsapp.set(null);
      }
    });
    this.destroyRef.onDestroy(() => this.form.controls.appSecret.reset(''));
  }

  ngOnInit(): void {
    if (!this.verSocial()) { this.carregando.set(false); return; }
    this.social.obterAplicativo().pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef), finalize(() => this.carregando.set(false))).subscribe({
      next: resposta => {
        if (!resposta.sucesso || !resposta.dados) { this.toast.erro('Não foi possível carregar o aplicativo Meta.'); return; }
        this.aplicarAplicativo(resposta.dados);
      },
      error: erro => this.toast.erroServidor(erro, 'Não foi possível carregar o aplicativo Meta.')
    });
    this.social.obterConexao().pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: resposta => { if (resposta.sucesso && resposta.dados) this.conexaoSocial.set(resposta.dados.conexao); }
    });
    if (this.verWhatsapp()) {
      this.whatsappService.obterConexao().pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef)).subscribe({
        next: resposta => { if (resposta.sucesso && resposta.dados) this.conexaoWhatsapp.set(resposta.dados); }
      });
    }
  }

  salvar(): void {
    this.form.markAllAsTouched();
    if (!this.podeEditar() || this.processando() || this.form.invalid) return;
    const valores = this.form.getRawValue();
    if (!this.configurado() && !valores.appSecret.trim()) { this.form.controls.appSecret.setErrors({ required: true }); return; }
    this.processando.set(true);
    this.social.salvarAplicativo({
      appId: valores.appId.trim(), appSecret: valores.appSecret.trim() || null,
      configId: this.aplicativo()?.configId ?? null, versaoEsperada: this.aplicativo()?.versao ?? null
    }).pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef), finalize(() => this.processando.set(false))).subscribe({
      next: resposta => {
        this.form.controls.appSecret.reset('');
        if (!resposta.sucesso || !resposta.dados) { this.toast.erro('Não foi possível salvar o aplicativo.'); return; }
        this.aplicarAplicativo(resposta.dados);
        this.toast.sucesso('Aplicativo Meta salvo.');
      },
      error: erro => { this.form.controls.appSecret.reset(''); this.toast.erroServidor(erro, 'Não foi possível salvar o aplicativo.'); }
    });
  }

  private aplicarAplicativo(dados: AplicativoMeta): void {
    this.aplicativo.set(dados);
    this.form.reset({ appId: dados.appId ?? '', appSecret: '' });
    this.marcarSalvo();
  }
}
