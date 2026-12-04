import { takeUntil } from 'rxjs';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ConfiguracoesService } from '../../services/configuracoes.service';
import { EmpresaCertificado, EmpresaIntegracao } from '../../models/configuracao.model';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { PT_TOGGLE } from '../../../../../shared/utils/pt-toggle';
import { PageHeaderComponent } from '../../../../../shared/components/page-header/page-header.component';
import { BreadcrumbComponent } from '../../../../../shared/components/breadcrumb/breadcrumb.component';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ConfiguracaoFormularioBase } from './configuracao-formulario.base';
@Component({ selector: 'app-configuracao-fiscal', standalone: true, imports: [FormsModule, RouterLink, ToggleSwitchModule, BreadcrumbComponent, PageHeaderComponent], templateUrl: './fiscal-configuracao.component.html', host: { class: 'flex-1 flex flex-col min-h-0' } })
export class FiscalConfiguracaoComponent extends ConfiguracaoFormularioBase implements OnInit {
    private readonly configuracoesService = inject(ConfiguracoesService);
    private readonly toast = inject(ToastService);
    readonly togglePt = PT_TOGGLE;
    readonly abas = [
        { id: 'certificado', rotulo: 'Certificado digital' },
        { id: 'regime', rotulo: 'Regime tributário' }
    ] as const;
    aba = signal<'certificado' | 'regime'>('certificado');
    carregando = signal(true);
    certificado = signal<EmpresaCertificado | null>(null);
    carregandoCertificado = signal(false);
    arquivoCertificado: File | null = null;
    senhaCertificado = '';
    ambienteNfeCertificado: 'prod' | 'homol' = 'prod';
    uploadandoCertificado = signal(false);
    desativandoCertificado = signal(false);
    integracao = signal<EmpresaIntegracao | null>(null);
    carregandoIntegracao = signal(false);
    integracaoRegime = 'sn';
    integracaoIcms = false;
    integracaoPisCofins = false;
    salvandoIntegracaoFiscal = signal(false);
    carregarCertificado() {
        this.carregandoCertificado.set(true);
        this.configuracoesService.obterCertificado().pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef)).subscribe({
            next: res => {
                this.certificado.set(res.dados ?? null);
                this.carregandoCertificado.set(false);
            },
            error: err => {
                this.toast.erroServidor(err, 'Não foi possível carregar o certificado.');
                this.carregandoCertificado.set(false);
            }
        });
    }
    aoSelecionarArquivoCertificado(event: Event) {
        const input = event.target as HTMLInputElement;
        this.arquivoCertificado = input.files?.[0] ?? null;
    }
    uploadCertificado() {
        if (!this.arquivoCertificado) {
            this.toast.erro('Selecione o arquivo .pfx do certificado.');
            return;
        }
        if (!this.senhaCertificado.trim()) {
            this.toast.erro('Informe a senha do certificado.');
            return;
        }
        this.uploadandoCertificado.set(true);
        this.configuracoesService.uploadCertificado(this.arquivoCertificado, this.senhaCertificado, this.ambienteNfeCertificado).pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef)).subscribe({
            next: res => {
                this.uploadandoCertificado.set(false);
                this.certificado.set(res.dados ?? null);
                this.senhaCertificado = '';
                this.arquivoCertificado = null;
                this.toast.sucesso('Certificado A1 salvo com sucesso.');
                this.marcarSalvo();
            },
            error: err => {
                this.uploadandoCertificado.set(false);
                this.toast.erroServidor(err, 'Não foi possível salvar o certificado.');
            }
        });
    }
    desativarCertificado(id: number) {
        this.desativandoCertificado.set(true);
        this.configuracoesService.desativarCertificado(id).pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef)).subscribe({
            next: () => {
                this.desativandoCertificado.set(false);
                this.certificado.set(null);
                this.toast.sucesso('Certificado desativado.');
                this.marcarSalvo();
            },
            error: err => {
                this.desativandoCertificado.set(false);
                this.toast.erroServidor(err, 'Não foi possível desativar o certificado.');
            }
        });
    }
    carregarIntegracao() {
        this.carregandoIntegracao.set(true);
        this.configuracoesService.obterIntegracao().pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef)).subscribe({
            next: res => {
                const d = res.dados;
                if (d) {
                    this.integracao.set(d);
                    this.integracaoRegime = d.regimeTributario;
                    this.integracaoIcms = d.icmsRecuperavel;
                    this.integracaoPisCofins = d.pisCofinsRecuperavel;
                }
                this.carregandoIntegracao.set(false);
            },
            error: err => {
                this.toast.erroServidor(err, 'Não foi possível carregar as configurações fiscais.');
                this.carregandoIntegracao.set(false);
            }
        });
    }
    salvarIntegracaoFiscal() {
        this.salvandoIntegracaoFiscal.set(true);
        this.configuracoesService.atualizarIntegracao({
            regimeTributario: this.integracaoRegime,
            icmsRecuperavel: this.integracaoIcms,
            pisCofinsRecuperavel: this.integracaoPisCofins
        }).pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef)).subscribe({
            next: res => {
                this.salvandoIntegracaoFiscal.set(false);
                this.integracao.set(res.dados ?? null);
                this.toast.sucesso('Regime tributário salvo.');
                this.marcarSalvo();
            },
            error: err => {
                this.salvandoIntegracaoFiscal.set(false);
                this.toast.erroServidor(err, 'Não foi possível salvar as configurações fiscais.');
            }
        });
    }
    ngOnInit() { this.carregarCertificado(); this.carregarIntegracao(); this.carregando.set(false); }
}
