import { takeUntil } from 'rxjs';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { ConfiguracoesService } from '../../services/configuracoes.service';
import { AuthService } from '../../../../../core/auth/auth.service';
import { environment } from '../../../../../../environments/environment';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { ConfirmService } from '../../../../../core/feedback/confirm.service';
import { CabecalhoConfiguracaoComponent } from '../../../../../shared/components/cabecalho-configuracao/cabecalho-configuracao.component';
import { CampoHintComponent } from '../../../../../shared/components/campo-hint/campo-hint.component';
import { BreadcrumbComponent } from '../../../../../shared/components/breadcrumb/breadcrumb.component';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BarraSalvarComponent } from '../../../../../shared/components/barra-salvar/barra-salvar.component';
import { ConfiguracaoFormularioBase } from './configuracao-formulario.base';
@Component({ selector: 'app-configuracao-integracoes', standalone: true, imports: [BarraSalvarComponent, FormsModule, CampoHintComponent, BreadcrumbComponent, CabecalhoConfiguracaoComponent], templateUrl: './integracoes-configuracao.component.html', host: { class: 'flex-1 flex flex-col min-h-0' } })
export class IntegracoesConfiguracaoComponent extends ConfiguracaoFormularioBase implements OnInit {
    private readonly configuracoesService = inject(ConfiguracoesService);
    private readonly auth = inject(AuthService);
    private readonly toast = inject(ToastService);
    private readonly confirm = inject(ConfirmService);
    carregando = signal(true);
    googleMerchantId = '';
    googleFeedModo: 'url' | 'api' = 'url';
    googleServiceAccountJson = '';
    googleFeedToken = '';
    metaCatalogId = '';
    metaFeedModo: 'url' | 'api' = 'url';
    metaTokenSistema = '';
    metaFeedToken = '';
    siteBaseUrl = '';
    salvandoIntegracoes = signal(false);
    storeCodeFeedLocal = '';
    tokenMascaradoFeedLocal = '';
    tokenClaroFeedLocal: string | null = null;
    versaoFeedLocal: string | null = null;
    mostrarTokenFeedLocal = signal(false);
    salvandoFeedLocal = signal(false);
    revelandoFeedLocal = signal(false);
    gerandoTokenFeedLocal = signal(false);
    feedLocalConfigurado(): boolean { return this.versaoFeedLocal !== null; }
    urlFeed(marketplace: 'google' | 'meta'): string {
        const empresaId = this.auth.empresaIdAtual();
        const token = marketplace === 'google' ? this.googleFeedToken : this.metaFeedToken;
        return `${environment.apiUrl}/v1/feed/${marketplace}/${empresaId}?token=${encodeURIComponent(token)}`;
    }
    urlFeedLocal(token: string): string {
        const empresaId = this.auth.empresaIdAtual();
        return `${environment.apiUrl}/v1/feed/local-inventory/${empresaId}?token=${encodeURIComponent(token)}`;
    }
    salvarFeedLocal() {
        const storeCode = this.storeCodeFeedLocal.trim();
        if (!storeCode) {
            this.toast.erro('Informe o código da loja.');
            return;
        }
        this.salvandoFeedLocal.set(true);
        this.configuracoesService.atualizarFeedLocal({ storeCode, gerarNovoToken: false, versaoEsperada: this.versaoFeedLocal })
            .pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: res => {
                    this.salvandoFeedLocal.set(false);
                    this.aplicarRespostaFeedLocal(res.dados!);
                    this.toast.sucesso('Configuração do inventário local salva.');
                },
                error: err => this.tratarErroFeedLocal(err, 'Não foi possível salvar a configuração.', () => this.salvandoFeedLocal.set(false))
            });
    }
    async gerarNovoTokenFeedLocal() {
        const storeCode = this.storeCodeFeedLocal.trim();
        if (!storeCode) {
            this.toast.erro('Informe o código da loja antes de gerar o token.');
            return;
        }
        const confirmado = await this.confirm.confirmar(
            'Gerar novo token do feed?',
            'A URL do feed que o Google já estiver usando deixa de funcionar imediatamente. Você precisa informar a nova URL no Google Business Profile.',
            { textoConfirmar: 'Gerar novo token' }
        );
        if (!confirmado) return;
        this.gerandoTokenFeedLocal.set(true);
        this.configuracoesService.atualizarFeedLocal({ storeCode, gerarNovoToken: true, versaoEsperada: this.versaoFeedLocal })
            .pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: res => {
                    this.gerandoTokenFeedLocal.set(false);
                    this.aplicarRespostaFeedLocal(res.dados!);
                    this.toast.sucesso('Novo token gerado.');
                },
                error: err => this.tratarErroFeedLocal(err, 'Não foi possível gerar o novo token.', () => this.gerandoTokenFeedLocal.set(false))
            });
    }
    async copiarUrlFeedLocal() {
        if (this.tokenClaroFeedLocal) {
            await this.copiarParaAreaDeTransferencia(this.urlFeedLocal(this.tokenClaroFeedLocal));
            return;
        }
        this.revelandoFeedLocal.set(true);
        this.configuracoesService.revelarTokenFeedLocal()
            .pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: async res => {
                    this.revelandoFeedLocal.set(false);
                    const dados = res.dados!;
                    this.tokenClaroFeedLocal = dados.token;
                    this.tokenMascaradoFeedLocal = this.mascararToken(dados.token);
                    this.versaoFeedLocal = dados.versao;
                    this.mostrarTokenFeedLocal.set(true);
                    await this.copiarParaAreaDeTransferencia(this.urlFeedLocal(dados.token));
                },
                error: err => this.tratarErroFeedLocal(err, 'Não foi possível revelar o token.', () => this.revelandoFeedLocal.set(false))
            });
    }
    private aplicarRespostaFeedLocal(dados: { storeCode: string; tokenNovo: string | null; tokenMascarado: string; versao: string }) {
        this.storeCodeFeedLocal = dados.storeCode;
        this.tokenMascaradoFeedLocal = dados.tokenMascarado;
        this.versaoFeedLocal = dados.versao;
        if (dados.tokenNovo) {
            this.tokenClaroFeedLocal = dados.tokenNovo;
            this.mostrarTokenFeedLocal.set(true);
        }
    }
    private tratarErroFeedLocal(err: unknown, mensagemPadrao: string, aoConcluir: () => void) {
        aoConcluir();
        if (err && typeof err === 'object' && 'status' in err && (err as { status: number }).status === 409) {
            this.toast.aviso('Configuração alterada por outra pessoa, recarregando.');
            this.carregarFeedLocal();
            return;
        }
        this.toast.erroServidor(err, mensagemPadrao);
    }
    private mascararToken(token: string): string {
        return token.length <= 4 ? token : `${'•'.repeat(token.length - 4)}${token.slice(-4)}`;
    }
    private async copiarParaAreaDeTransferencia(texto: string): Promise<void> {
        try {
            await navigator.clipboard.writeText(texto);
            this.toast.sucesso('URL do feed copiada.');
        } catch {
            this.toast.erro('Não foi possível copiar. Selecione o texto e copie.');
        }
    }
    private carregarFeedLocal() {
        this.configuracoesService.obterFeedLocal()
            .pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: res => {
                    const feedLocal = res.dados ?? null;
                    this.storeCodeFeedLocal = feedLocal?.storeCode ?? '';
                    this.tokenMascaradoFeedLocal = feedLocal?.tokenMascarado ?? '';
                    this.versaoFeedLocal = feedLocal?.versao ?? null;
                    this.tokenClaroFeedLocal = null;
                    this.mostrarTokenFeedLocal.set(false);
                },
                error: err => this.toast.erroServidor(err, 'Não foi possível carregar o inventário local.')
            });
    }
    salvarIntegracoes() {
        this.salvandoIntegracoes.set(true);
        const chamadas = [
            this.configuracoesService.atualizar('google_merchant_id', this.googleMerchantId.trim()),
            this.configuracoesService.atualizar('google_feed_modo', this.googleFeedModo),
            this.configuracoesService.atualizar('google_feed_token', this.googleFeedToken.trim()),
            this.configuracoesService.atualizar('meta_catalog_id', this.metaCatalogId.trim()),
            this.configuracoesService.atualizar('meta_feed_modo', this.metaFeedModo),
            this.configuracoesService.atualizar('meta_feed_token', this.metaFeedToken.trim()),
            this.configuracoesService.atualizar('site_base_url', this.siteBaseUrl.trim())
        ];
        if (this.googleServiceAccountJson.trim()) {
            chamadas.push(this.configuracoesService.atualizar('google_service_account_json', this.googleServiceAccountJson.trim()));
        }
        if (this.metaTokenSistema.trim()) {
            chamadas.push(this.configuracoesService.atualizar('meta_token_sistema', this.metaTokenSistema.trim()));
        }
        forkJoin(chamadas).pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef)).subscribe({
            next: () => {
                this.salvandoIntegracoes.set(false);
                this.toast.sucesso('Integrações salvas.');
                this.marcarSalvo();
                this.carregar();
            },
            error: err => {
                this.salvandoIntegracoes.set(false);
                this.toast.erroServidor(err, 'Não foi possível salvar as integrações.');
            }
        });
    }
    protected override recarregarDados(): void | Promise<void> { return this.carregar(); }
    carregar() {
        this.carregando.set(true);
        forkJoin({
            configuracoes: this.configuracoesService.listar(),
            feedLocal: this.configuracoesService.obterFeedLocal()
        }).pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef)).subscribe({
            next: ({ configuracoes, feedLocal }) => {
                const configs = configuracoes.dados ?? [];
                const mapa = new Map(configs.map(c => [c.chave, c.valor] as [
                    string,
                    string | undefined
                ]));
                this.googleMerchantId = mapa.get('google_merchant_id') ?? '';
                this.googleFeedModo = (mapa.get('google_feed_modo') as 'url' | 'api') ?? 'url';
                this.googleServiceAccountJson = '';
                this.googleFeedToken = mapa.get('google_feed_token') ?? '';
                this.metaCatalogId = mapa.get('meta_catalog_id') ?? '';
                this.metaFeedModo = (mapa.get('meta_feed_modo') as 'url' | 'api') ?? 'url';
                this.metaTokenSistema = '';
                this.metaFeedToken = mapa.get('meta_feed_token') ?? '';
                this.siteBaseUrl = mapa.get('site_base_url') ?? '';
                const dadosFeedLocal = feedLocal.dados ?? null;
                this.storeCodeFeedLocal = dadosFeedLocal?.storeCode ?? '';
                this.tokenMascaradoFeedLocal = dadosFeedLocal?.tokenMascarado ?? '';
                this.versaoFeedLocal = dadosFeedLocal?.versao ?? null;
                this.tokenClaroFeedLocal = null;
                this.mostrarTokenFeedLocal.set(false);
                this.carregando.set(false);
            },
            error: err => { this.toast.erroServidor(err, 'Não foi possível carregar as configurações.'); this.carregando.set(false); }
        });
    }
    ngOnInit() { this.carregar(); }
}
