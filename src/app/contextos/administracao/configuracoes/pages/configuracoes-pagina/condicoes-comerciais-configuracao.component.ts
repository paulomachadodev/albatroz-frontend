import { takeUntil } from 'rxjs';
import { SelectModule } from 'primeng/select';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CondicoesComerciaisService } from '../../../../cotacao/configuracoes/services/condicoes-comerciais.service';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { CabecalhoConfiguracaoComponent } from '../../../../../shared/components/cabecalho-configuracao/cabecalho-configuracao.component';
import { BreadcrumbComponent } from '../../../../../shared/components/breadcrumb/breadcrumb.component';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CampoMoedaComponent } from '../../../../../shared/components/campo-moeda/campo-moeda.component';
import { PT_TOGGLE } from '../../../../../shared/utils/pt-toggle';
import { PERFIL_SELECT_PT } from '../../../../../shared/utils/pt-select';
import { BarraSalvarComponent } from '../../../../../shared/components/barra-salvar/barra-salvar.component';
import { ConfiguracaoFormularioBase } from './configuracao-formulario.base';
@Component({ selector: 'app-configuracao-condicoes-comerciais', standalone: true, imports: [BarraSalvarComponent, RouterLink, SelectModule, ToggleSwitchModule, CampoMoedaComponent, FormsModule, BreadcrumbComponent, CabecalhoConfiguracaoComponent], templateUrl: './condicoes-comerciais-configuracao.component.html', host: { class: 'flex-1 flex flex-col min-h-0' } })
export class CondicoesComerciaisConfiguracaoComponent extends ConfiguracaoFormularioBase implements OnInit {
    protected override permissaoEdicao = 'cotacoes:editar';
    readonly togglePt = PT_TOGGLE;
    readonly selectPt = PERFIL_SELECT_PT;
    private readonly condicoesComerciaisService = inject(CondicoesComerciaisService);
    private readonly toast = inject(ToastService);
    carregando = signal(true);
    carregandoCondicoesComerciais = signal(true);
    salvandoCondicoesComerciais = signal(false);
    condicoesComerciaisCadastradas = signal(false);
    parcelaMinimaValor = 40;
    parcelasMaximas = 6;
    descontoPixPercentual = 5;
    descontoDinheiroPercentual = 5;
    descontoEscolaParceiraPixPercentual = 10;
    descontoEscolaParceiraDinheiroPercentual = 10;
    validadeDias = 7;
    textoEntrega = '';
    textoRetirada = '';
    textoObservacaoCores = '';
    textoAvisoPrecoEstoque = '';
    rotuloPagamentoDebito = '';
    whatsappAtendimento = '';
    textoHorarioAtendimento = '';
    reconferirPorPreco = false;
    reconferirPorEstoque = false;
    mesViradaAnoLetivo = 11;
    semDescontoSulfite = false;
    semDescontoPromocao = false;
    maximoItensRetirados = 5;
    readonly mesesDeVirada = ['julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'].map((nome, indice) => ({ valor: indice + 7, rotulo: `1º de ${nome}` }));
    carregarCondicoesComerciais() {
        this.carregandoCondicoesComerciais.set(true);
        this.condicoesComerciaisService.obter().pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef)).subscribe({
            next: res => {
                const dados = res.dados;
                if (dados) {
                    this.condicoesComerciaisCadastradas.set(true);
                    this.parcelaMinimaValor = dados.parcelaMinimaValor;
                    this.parcelasMaximas = dados.parcelasMaximas;
                    this.descontoPixPercentual = dados.descontoPixPercentual;
                    this.descontoDinheiroPercentual = dados.descontoDinheiroPercentual;
                    this.descontoEscolaParceiraPixPercentual = dados.descontoEscolaParceiraPixPercentual;
                    this.descontoEscolaParceiraDinheiroPercentual = dados.descontoEscolaParceiraDinheiroPercentual;
                    this.validadeDias = dados.validadeDias;
                    this.textoEntrega = dados.textoEntrega ?? '';
                    this.textoRetirada = dados.textoRetirada ?? '';
                    this.textoObservacaoCores = dados.textoObservacaoCores;
                    this.textoAvisoPrecoEstoque = dados.textoAvisoPrecoEstoque;
                    this.rotuloPagamentoDebito = dados.rotuloPagamentoDebito;
                    this.whatsappAtendimento = dados.whatsappAtendimento;
                    this.textoHorarioAtendimento = dados.textoHorarioAtendimento;
                    this.reconferirPorPreco = dados.reconferirPorPreco;
                    this.reconferirPorEstoque = dados.reconferirPorEstoque;
                    this.mesViradaAnoLetivo = dados.mesViradaAnoLetivo;
                    this.semDescontoSulfite = dados.semDescontoSulfite;
                    this.semDescontoPromocao = dados.semDescontoPromocao;
                    this.maximoItensRetirados = dados.maximoItensRetirados ?? 5;
                }
                else {
                    this.condicoesComerciaisCadastradas.set(false);
                }
                this.carregandoCondicoesComerciais.set(false);
            },
            error: err => {
                this.toast.erroServidor(err, 'Não foi possível carregar as condições comerciais.');
                this.carregandoCondicoesComerciais.set(false);
            }
        });
    }
    salvarCondicoesComerciais() {
        this.salvandoCondicoesComerciais.set(true);
        this.condicoesComerciaisService.atualizar({
            parcelaMinimaValor: this.parcelaMinimaValor,
            parcelasMaximas: this.parcelasMaximas,
            descontoPixPercentual: this.descontoPixPercentual,
            descontoDinheiroPercentual: this.descontoDinheiroPercentual,
            descontoEscolaParceiraPixPercentual: this.descontoEscolaParceiraPixPercentual,
            descontoEscolaParceiraDinheiroPercentual: this.descontoEscolaParceiraDinheiroPercentual,
            validadeDias: this.validadeDias,
            textoEntrega: this.textoEntrega.trim() || null,
            textoRetirada: this.textoRetirada.trim() || null,
            textoObservacaoCores: this.textoObservacaoCores,
            textoAvisoPrecoEstoque: this.textoAvisoPrecoEstoque,
            rotuloPagamentoDebito: this.rotuloPagamentoDebito,
            whatsappAtendimento: this.whatsappAtendimento,
            textoHorarioAtendimento: this.textoHorarioAtendimento,
            reconferirPorPreco: this.reconferirPorPreco,
            reconferirPorEstoque: this.reconferirPorEstoque,
            mesViradaAnoLetivo: this.mesViradaAnoLetivo,
            semDescontoSulfite: this.semDescontoSulfite,
            semDescontoPromocao: this.semDescontoPromocao,
            maximoItensRetirados: Math.min(99, Math.max(0, Math.trunc(Number(this.maximoItensRetirados) || 0)))
        }).pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef)).subscribe({
            next: () => {
                this.salvandoCondicoesComerciais.set(false);
                this.condicoesComerciaisCadastradas.set(true);
                this.toast.sucesso('Condições comerciais salvas.');
                this.marcarSalvo();
            },
            error: err => {
                this.salvandoCondicoesComerciais.set(false);
                this.toast.erroServidor(err, 'Não foi possível salvar as condições comerciais.');
            }
        });
    }
    protected override recarregarDados(): void { this.carregarCondicoesComerciais(); }
    ngOnInit() { this.carregarCondicoesComerciais(); this.carregando.set(false); }
}
