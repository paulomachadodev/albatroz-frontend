import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, forkJoin, map, of, catchError, takeUntil } from 'rxjs';
import { AuthService } from '../../../../../core/auth/auth.service';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { BreadcrumbComponent } from '../../../../../shared/components/breadcrumb/breadcrumb.component';
import { CabecalhoConfiguracaoComponent } from '../../../../../shared/components/cabecalho-configuracao/cabecalho-configuracao.component';
import {
  CANAL_COMENTARIO_FACEBOOK, CANAL_COMENTARIO_INSTAGRAM, CANAL_DIRECT_INSTAGRAM, CANAL_MESSENGER, ConexaoRespostasSociais, OPCOES_CANAL, RespostaSocialConfig, TesteRespostaResultado, ehCanalConversa, rotuloIntencao
} from '../../../../respostas-sociais/models/respostas-sociais.model';
import { RespostasSociaisService } from '../../../../respostas-sociais/services/respostas-sociais.service';
import { CLASSE_BADGE } from './badge-estado';
import { ConfiguracaoFormularioBase } from './configuracao-formulario.base';
import { RespostaSocialCanalCartaoComponent } from './resposta-social-canal-cartao.component';

type AbaRespostas = 'instagram' | 'facebook' | 'dados' | 'testar';

const ABAS_RESPOSTAS: { id: AbaRespostas; titulo: string }[] = [
  { id: 'instagram', titulo: 'Instagram' },
  { id: 'facebook', titulo: 'Facebook' },
  { id: 'dados', titulo: 'Dados que a IA usa' },
  { id: 'testar', titulo: 'Testar' }
];

@Component({
  selector: 'app-respostas-sociais-configuracao',
  standalone: true,
  imports: [DatePipe, FormsModule, ReactiveFormsModule, RouterLink, BreadcrumbComponent, CabecalhoConfiguracaoComponent, RespostaSocialCanalCartaoComponent],
  templateUrl: './respostas-sociais-configuracao.component.html',
  host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class RespostasSociaisConfiguracaoComponent extends ConfiguracaoFormularioBase implements OnInit {
  private readonly service = inject(RespostasSociaisService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  protected override permissaoEdicao = 'respostas_sociais:configurar';

  readonly classeBadge = CLASSE_BADGE;
  readonly opcoesCanal = OPCOES_CANAL;
  readonly rotuloIntencao = rotuloIntencao;
  readonly carregando = signal(true);
  readonly assinando = signal(false);
  readonly testando = signal(false);
  readonly configComentario = signal<RespostaSocialConfig | null>(null);
  readonly configDirect = signal<RespostaSocialConfig | null>(null);
  readonly configFacebook = signal<RespostaSocialConfig | null>(null);
  readonly configMessenger = signal<RespostaSocialConfig | null>(null);
  readonly conexao = signal<ConexaoRespostasSociais | null>(null);
  readonly resultadoTeste = signal<TesteRespostaResultado | null>(null);
  readonly erroTeste = signal<string | null>(null);
  private readonly auth = inject(AuthService);
  private readonly navegador = inject(Router);
  private readonly rota = inject(ActivatedRoute);
  private readonly abaDaUrl = toSignal(this.rota.queryParamMap.pipe(map(parametros => parametros.get('aba'))), { initialValue: this.rota.snapshot.queryParamMap.get('aba') });
  readonly dadosEmpresa = computed(() => this.configComentario() ?? this.configDirect() ?? this.configFacebook() ?? this.configMessenger());
  readonly podeAbrirCadastro = computed(() => this.contextoValido() && this.auth.temPermissao('configuracoes:ler'));
  readonly abasVisiveis = computed(() => ABAS_RESPOSTAS.filter(aba =>
    aba.id === 'instagram' || aba.id === 'facebook' || (aba.id === 'dados' && !!this.dadosEmpresa()) || (aba.id === 'testar' && !!this.dadosEmpresa() && this.podeEditar())));
  readonly abaAtiva = computed<AbaRespostas>(() => {
    const pedida = this.abaDaUrl();
    return this.abasVisiveis().find(aba => aba.id === pedida)?.id ?? 'instagram';
  });
  readonly precisaReconectar = computed(() => {
    const atual = this.conexao();
    return !!atual && (!atual.conectada || !atual.podeResponderComentarios || atual.escoposFaltando.length > 0);
  });
  readonly facebookPronto = computed(() => {
    const atual = this.conexao();
    return !!atual && atual.paginaSelecionada && (atual.podeResponderComentariosFacebook || atual.podeResponderMessenger);
  });
  readonly escoposFaltandoFacebook = computed(() => {
    const atual = this.conexao();
    if (!atual) return [];
    return [...new Set([...atual.escoposFaltandoComentariosFacebook, ...atual.escoposFaltandoMessenger])];
  });
  readonly precisaReconectarFacebook = computed(() => {
    const atual = this.conexao();
    return !!atual && atual.paginaSelecionada && (!atual.podeResponderComentariosFacebook || !atual.podeResponderMessenger || this.escoposFaltandoFacebook().length > 0);
  });

  readonly teste = this.fb.nonNullable.group({
    canal: [CANAL_COMENTARIO_INSTAGRAM as number],
    texto: ['', [Validators.required, Validators.maxLength(2200)]],
    nomeAutor: ['', [Validators.maxLength(120)]]
  });

  private readonly cartoesAlterados: Record<number, boolean> = {};

  get testeDirect(): boolean {
    return ehCanalConversa(this.teste.controls.canal.value);
  }

  ngOnInit(): void {
    this.carregarTudo();
  }

  protected override recarregarDados(): void {
    this.carregarTudo();
  }

  private carregarTudo(): void {
    this.carregando.set(true);
    const falhaConfig = (erro: unknown) => { this.toast.erroServidor(erro, 'Não foi possível carregar a configuração.'); return of(null); };
    forkJoin({
      comentario: this.service.obterConfig(CANAL_COMENTARIO_INSTAGRAM).pipe(catchError(falhaConfig)),
      direct: this.service.obterConfig(CANAL_DIRECT_INSTAGRAM).pipe(catchError(falhaConfig)),
      facebook: this.service.obterConfig(CANAL_COMENTARIO_FACEBOOK).pipe(catchError(falhaConfig)),
      messenger: this.service.obterConfig(CANAL_MESSENGER).pipe(catchError(falhaConfig)),
      conexao: this.service.obterConexao().pipe(catchError(erro => { this.toast.erroServidor(erro, 'Não foi possível carregar a conexão.'); return of(null); }))
    }).pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef), finalize(() => this.carregando.set(false))).subscribe(({ comentario, direct, facebook, messenger, conexao }) => {
      this.configComentario.set(comentario?.sucesso && comentario.dados ? comentario.dados : null);
      this.configDirect.set(direct?.sucesso && direct.dados ? direct.dados : null);
      this.configFacebook.set(facebook?.sucesso && facebook.dados ? facebook.dados : null);
      this.configMessenger.set(messenger?.sucesso && messenger.dados ? messenger.dados : null);
      if (conexao?.sucesso && conexao.dados) this.conexao.set(conexao.dados);
    });
  }

  trocarAba(aba: AbaRespostas): void {
    void this.navegador.navigate([], { relativeTo: this.rota, queryParams: { aba: aba === 'instagram' ? null : aba }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  aoSalvarComentario(dados: RespostaSocialConfig): void {
    this.configComentario.set(dados);
  }

  aoSalvarDirect(dados: RespostaSocialConfig): void {
    this.configDirect.set(dados);
  }

  aoSalvarFacebook(dados: RespostaSocialConfig): void {
    this.configFacebook.set(dados);
  }

  aoSalvarMessenger(dados: RespostaSocialConfig): void {
    this.configMessenger.set(dados);
  }

  aoAlterarCartao(canal: number, alterado: boolean): void {
    this.cartoesAlterados[canal] = alterado;
    this.alterado.set(Object.values(this.cartoesAlterados).some(Boolean));
  }

  aoMudarCanalTeste(): void {
    this.resultadoTeste.set(null);
    this.erroTeste.set(null);
  }

  recarregar(): void {
    this.carregarTudo();
  }

  assinarWebhook(): void {
    if (!this.podeEditar() || this.assinando()) return;
    this.assinando.set(true);
    this.service.assinarWebhook().pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef), finalize(() => this.assinando.set(false))).subscribe({
      next: resposta => {
        if (!resposta.sucesso) { this.toast.erro('Erro', resposta.erro?.mensagem ?? 'Não foi possível assinar o webhook.'); return; }
        const semComentarios = resposta.parcial || (resposta.camposNaoAssinados?.length ?? 0) > 0;
        if (semComentarios) this.toast.aviso('Mensagens assinadas. Os comentários ficam assinados pelo painel da Meta.');
        else this.toast.sucesso('Webhook assinado: comentários e mensagens.');
      },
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
    this.service.testar({ canal: v.canal, texto: v.texto.trim(), nomeAutor: v.nomeAutor.trim() || null })
      .pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef), finalize(() => this.testando.set(false))).subscribe({
        next: resposta => {
          if (!resposta.sucesso || !resposta.dados) { this.erroTeste.set('Não foi possível testar agora.'); return; }
          this.resultadoTeste.set(resposta.dados);
        },
        error: erro => this.erroTeste.set(this.toast.mensagemServidor(erro, 'Não foi possível testar agora.'))
      });
  }
}
