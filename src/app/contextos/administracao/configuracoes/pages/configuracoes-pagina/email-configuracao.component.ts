import { takeUntil } from 'rxjs';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { ConfiguracoesService } from '../../services/configuracoes.service';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { CampoHintComponent } from '../../../../../shared/components/campo-hint/campo-hint.component';
import { CabecalhoConfiguracaoComponent } from '../../../../../shared/components/cabecalho-configuracao/cabecalho-configuracao.component';
import { BreadcrumbComponent } from '../../../../../shared/components/breadcrumb/breadcrumb.component';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { PT_TOGGLE } from '../../../../../shared/utils/pt-toggle';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BarraSalvarComponent } from '../../../../../shared/components/barra-salvar/barra-salvar.component';
import { ConfiguracaoFormularioBase } from './configuracao-formulario.base';
@Component({ selector: 'app-configuracao-email', standalone: true, imports: [BarraSalvarComponent, FormsModule, ToggleSwitchModule, CampoHintComponent, BreadcrumbComponent, CabecalhoConfiguracaoComponent], templateUrl: './email-configuracao.component.html', host: { class: 'flex-1 flex flex-col min-h-0' } })
export class EmailConfiguracaoComponent extends ConfiguracaoFormularioBase implements OnInit {
    private readonly configuracoesService = inject(ConfiguracoesService);
    private readonly toast = inject(ToastService);
    readonly togglePt = PT_TOGGLE;
    carregando = signal(true);
    salvando = signal(false);
    smtpHost = '';
    smtpPort = '465';
    smtpSsl = true;
    smtpUsuario = '';
    smtpSenha = '';
    smtpRemetente = '';
    smtpNomeRemetente = '';
    senhaJaConfigurada = false;
    salvarEmail() {
        if (!this.smtpHost.trim() || !this.smtpUsuario.trim()) {
            this.toast.erro('Servidor SMTP e usuário são obrigatórios.');
            return;
        }
        this.salvando.set(true);
        const chamadas = [
            this.configuracoesService.atualizar('smtp_host', this.smtpHost.trim()),
            this.configuracoesService.atualizar('smtp_port', this.smtpPort.trim() || '465'),
            this.configuracoesService.atualizar('smtp_ssl', String(this.smtpSsl)),
            this.configuracoesService.atualizar('smtp_usuario', this.smtpUsuario.trim()),
            this.configuracoesService.atualizar('smtp_remetente', this.smtpRemetente.trim() || this.smtpUsuario.trim()),
            this.configuracoesService.atualizar('smtp_nome_remetente', this.smtpNomeRemetente.trim() || 'Albatroz Papelaria')
        ];
        if (this.smtpSenha.trim()) {
            chamadas.push(this.configuracoesService.atualizar('smtp_senha', this.smtpSenha.trim()));
        }
        forkJoin(chamadas).pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef)).subscribe({
            next: () => {
                this.salvando.set(false);
                this.toast.sucesso('Configurações de e-mail salvas.');
                this.marcarSalvo();
                this.carregar();
            },
            error: err => {
                this.salvando.set(false);
                this.toast.erroServidor(err, 'Não foi possível salvar as configurações de e-mail.');
            }
        });
    }
    protected override recarregarDados(): void | Promise<void> { return this.carregar(); }
    carregar() {
        this.carregando.set(true);
        this.configuracoesService.listar().pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef)).subscribe({ next: res => {
                const configs = res.dados ?? [];
                const mapa = new Map(configs.map(c => [c.chave, c.valor] as [
                    string,
                    string | undefined
                ]));
                this.smtpHost = mapa.get('smtp_host') ?? '';
                this.smtpPort = mapa.get('smtp_port') ?? '465';
                this.smtpSsl = (mapa.get('smtp_ssl') ?? 'true') !== 'false';
                this.smtpUsuario = mapa.get('smtp_usuario') ?? '';
                this.smtpRemetente = mapa.get('smtp_remetente') ?? '';
                this.smtpNomeRemetente = mapa.get('smtp_nome_remetente') ?? '';
                this.senhaJaConfigurada = !!mapa.get('smtp_senha');
                this.smtpSenha = '';
                this.carregando.set(false);
            }, error: err => { this.toast.erroServidor(err, 'Não foi possível carregar as configurações.'); this.carregando.set(false); } });
    }
    ngOnInit() { this.carregar(); }
}
