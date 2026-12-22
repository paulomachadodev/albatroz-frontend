import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ChartModule } from 'primeng/chart';
import { AuthService } from '../../core/auth/auth.service';
import { ThemeService } from '../../core/theme/theme.service';
import { Subscription } from 'rxjs';
import { DashboardService, DashboardResumo, GranularidadeDashboard, CategoriaVenda, PeriodoResumo, ResumoPeriodo } from './dashboard.service';
import { ToastService } from '../../core/feedback/toast.service';
import { GraficoBarrasComponent } from '../../shared/components/grafico-barras/grafico-barras.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { VendasService } from '../vendas/services/vendas.service';
import { BotaoValoresOcultosComponent } from './botao-valores-ocultos.component';
import { QUANTIDADE_OCULTA, REAIS_OCULTOS, ValoresOcultosService } from './valores-ocultos.service';

interface Kpi {
  titulo: string;
  valor:  string;
  delta:  string;
  positivo: boolean;
  icone:  string;
  cor:    string;
  rota?:  string;
  subtitulo?: string;
  anoPassado?: string;
  intervaloAnoPassado?: string;
  carregando?: boolean;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, ChartModule, RouterLink, GraficoBarrasComponent, ModalComponent, BotaoValoresOcultosComponent],
  templateUrl: './dashboard.component.html',
  host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class DashboardComponent implements OnInit {
  readonly auth = inject(AuthService);
  private theme = inject(ThemeService);
  private dashboardService = inject(DashboardService);
  private vendasService = inject(VendasService);
  private toast = inject(ToastService);
  readonly ocultos = inject(ValoresOcultosService).ocultos;

  carregando = signal(true);
  resumo = signal<DashboardResumo | null>(null);
  granularidade = signal<GranularidadeDashboard>('mes');
  granularidades: { valor: GranularidadeDashboard; rotulo: string }[] = [
    { valor: 'dia', rotulo: 'Dia' },
    { valor: 'mes', rotulo: 'Mês' },
    { valor: 'ano', rotulo: 'Ano' }
  ];

  saudacao = computed(() => {
    const h = new Date().getHours();
    if (h < 6)  return 'Boa madrugada';
    if (h < 12) return 'Bom dia';
    if (h < 18) return 'Boa tarde';
    return 'Boa noite';
  });

  primeiroNome = computed(() => this.auth.usuario()?.nome?.split(' ')[0] ?? 'Visitante');

  periodo = signal<PeriodoResumo>('mes');
  periodos: { valor: PeriodoResumo; rotulo: string; rotuloAtual: string }[] = [
    { valor: 'dia', rotulo: 'Hoje', rotuloAtual: 'Hoje' },
    { valor: 'semana', rotulo: 'Semana', rotuloAtual: 'Esta semana' },
    { valor: 'mes', rotulo: 'Mês', rotuloAtual: 'Este mês' },
    { valor: 'ano', rotulo: 'Ano', rotuloAtual: 'Este ano' }
  ];
  resumoPeriodo = signal<ResumoPeriodo | null>(null);
  carregandoPeriodo = signal(true);
  private assinaturaPeriodo?: Subscription;

  ngOnInit(): void {
    this.carregar();
    this.carregarPeriodo();
  }

  carregarPeriodo(): void {
    this.assinaturaPeriodo?.unsubscribe();
    this.carregandoPeriodo.set(true);
    this.assinaturaPeriodo = this.dashboardService.obterResumoPeriodo(this.periodo()).subscribe({
      next: res => {
        this.resumoPeriodo.set(res.dados ?? null);
        this.carregandoPeriodo.set(false);
      },
      error: err => {
        this.resumoPeriodo.set(null);
        this.toast.erroServidor(err, 'Não foi possível carregar os números do período.');
        this.carregandoPeriodo.set(false);
      }
    });
  }

  mudarPeriodo(p: PeriodoResumo): void {
    if (this.periodo() === p) return;
    this.periodo.set(p);
    this.carregarPeriodo();
  }

  carregar(): void {
    this.carregando.set(true);
    this.dashboardService.obter(this.granularidade()).subscribe({
      next: res => {
        this.resumo.set(res.dados ?? null);
        this.carregando.set(false);
      },
      error: err => {
        this.toast.erroServidor(err, 'Não foi possível carregar o dashboard.');
        this.carregando.set(false);
      }
    });
  }

  mudarGranularidade(g: GranularidadeDashboard): void {
    if (this.granularidade() === g) return;
    this.granularidade.set(g);
    this.carregar();
  }

  private percentual(atual: number, anterior: number): { texto: string; positivo: boolean } {
    if (anterior <= 0) return { texto: atual > 0 ? '+100%' : '0%', positivo: atual >= 0 };
    const pct = ((atual - anterior) / anterior) * 100;
    const sinal = pct >= 0 ? '+' : '';
    return { texto: `${sinal}${pct.toFixed(1)}%`, positivo: pct >= 0 };
  }

  kpis = computed<Kpi[]>(() => {
    const r = this.resumo();
    if (!r) return [];

    const p = this.resumoPeriodo();
    const ocultos = this.ocultos();
    const carregandoPeriodo = this.carregandoPeriodo();
    const rotuloAtual = this.periodos.find(x => x.valor === this.periodo())?.rotuloAtual ?? '';
    const rotuloAnoPassado = p ? this.rotuloAnoPassado(p) : '';

    const cartaoPeriodo = (
      titulo: string, icone: string, cor: string,
      atual: number | undefined, anoPassado: number | undefined,
      formatar: (v: number) => string
    ): Kpi => {
      if (!p || atual === undefined || anoPassado === undefined) {
        return { titulo, valor: '-', delta: '', positivo: true, icone, cor, subtitulo: rotuloAtual, carregando: carregandoPeriodo };
      }
      const delta = this.percentual(atual, anoPassado);
      return {
        titulo, valor: formatar(atual),
        delta: ocultos ? '' : delta.texto, positivo: delta.positivo,
        icone, cor, subtitulo: rotuloAtual,
        anoPassado: `Mesmo período de ${this.anoDe(p.inicioAnoPassado)}: ${formatar(anoPassado)}`,
        intervaloAnoPassado: rotuloAnoPassado,
        carregando: carregandoPeriodo
      };
    };

    return [
      cartaoPeriodo('Faturamento', 'payments', 'text-emerald-600 bg-emerald-100 dark:bg-emerald-900/40',
        p?.atual.faturamento, p?.anoPassado.faturamento, v => this.exibirReais(v)),
      cartaoPeriodo('Pedidos', 'shopping_cart', 'text-primary bg-primary/10',
        p?.atual.pedidos, p?.anoPassado.pedidos, v => this.exibirQuantidade(v)),
      cartaoPeriodo('Ticket médio', 'receipt_long', 'text-violet-600 bg-violet-100 dark:bg-violet-900/40',
        p?.atual.ticketMedio, p?.anoPassado.ticketMedio, v => this.exibirReais(v)),
      {
        titulo: 'Risco de ruptura', valor: `${r.produtosEstoqueCritico} produto(s)`,
        delta: r.produtosEstoqueCritico > 0 ? 'atenção' : 'ok', positivo: r.produtosEstoqueCritico === 0,
        icone: 'warning', cor: 'text-rose-600 bg-rose-100 dark:bg-rose-900/40', subtitulo: 'ver detalhe',
        rota: this.auth.temPermissao('painel_estoque:ler') ? '/estoque' : undefined
      }
    ];
  });

  private anoDe(data: string): string {
    return data.slice(0, 4);
  }

  private dataCompleta(data: string): string {
    const [ano, mes, dia] = data.split('-');
    return `${dia}/${mes}/${ano}`;
  }

  private rotuloAnoPassado(p: ResumoPeriodo): string {
    if (p.inicioAnoPassado === p.fimAnoPassado) return this.dataCompleta(p.inicioAnoPassado);
    const [, mes, dia] = p.inicioAnoPassado.split('-');
    return `${dia}/${mes} a ${this.dataCompleta(p.fimAnoPassado)}`;
  }

  private nomesMeses = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];

  private formatarRotulo(chave: string): string {
    const g = this.granularidade();
    if (g === 'dia') {
      const [, mes, dia] = chave.split('-');
      return `${dia}/${mes}`;
    }
    if (g === 'ano') return chave;
    const [ano, mes] = chave.split('-');
    return `${this.nomesMeses[Number(mes) - 1]}/${ano.slice(2)}`;
  }

  rotuloPeriodoAnterior = computed(() => {
    const g = this.granularidade();
    if (g === 'dia') return '30 dias anteriores';
    if (g === 'ano') return '5 anos anteriores';
    return 'Mesmo período, ano passado';
  });

  chartData = computed(() => {
    const r = this.resumo();
    if (!r) return null;

    const corTexto = this.theme.temaAtual() === 'dark' ? '#94a3b8' : '#64748b';
    const corAnterior = this.theme.temaAtual() === 'dark' ? '#475569' : '#cbd5e1';

    return {
      labels: r.serieAtual.map(p => this.formatarRotulo(p.chave)),
      datasets: [
        {
          label: 'Período atual',
          data: r.serieAtual.map(p => p.valor),
          borderColor: '#1754cf',
          backgroundColor: 'rgba(23, 84, 207, 0.12)',
          fill: true,
          tension: 0.35,
          pointRadius: 3,
          pointBackgroundColor: '#1754cf'
        },
        {
          label: this.rotuloPeriodoAnterior(),
          data: r.seriePeriodoAnterior.map(p => p.valor),
          borderColor: corAnterior,
          backgroundColor: 'transparent',
          borderDash: [5, 4],
          fill: false,
          tension: 0.35,
          pointRadius: 0
        }
      ],
      _corTexto: corTexto
    };
  });

  chartOptions = computed(() => {
    const corTexto = this.theme.temaAtual() === 'dark' ? '#94a3b8' : '#64748b';
    const corGrade = this.theme.temaAtual() === 'dark' ? '#1e293b' : '#f1f5f9';

    return {
      maintainAspectRatio: false,
      responsive: true,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: true, position: 'bottom', labels: { color: corTexto, usePointStyle: true, boxWidth: 8, padding: 16 } },
        tooltip: {
          callbacks: {
            label: (ctx: { dataset: { label?: string }; parsed: { y: number } }) =>
              `${ctx.dataset.label}: ${this.formatarReais(ctx.parsed.y)}`
          }
        }
      },
      scales: {
        x: { ticks: { color: corTexto }, grid: { display: false } },
        y: { ticks: { color: corTexto, callback: (v: number) => this.formatarReaisCompacto(v) }, grid: { color: corGrade } }
      }
    };
  });

  formatarReais(valor?: number): string {
    if (valor == null) return '-';
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  exibirReais(valor?: number): string {
    return this.ocultos() ? REAIS_OCULTOS : this.formatarReais(valor);
  }

  exibirQuantidade(valor: number): string {
    return this.ocultos() ? QUANTIDADE_OCULTA : valor.toLocaleString('pt-BR');
  }

  formatarPercentual(valor: number): string {
    return `${Math.abs(valor).toFixed(1)}%`;
  }

  private formatarReaisCompacto(valor: number): string {
    if (valor >= 1000) return `${(valor / 1000).toFixed(0)}k`;
    return String(valor);
  }

  formatarData(valor: string): string {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(valor);
    return m ? `${m[3]}/${m[2]}` : '-';
  }

  iniciais(nome: string): string {
    const partes = nome.trim().split(/\s+/);
    const a = partes[0]?.[0] ?? '';
    const b = partes.length > 1 ? partes[partes.length - 1][0] : '';
    return (a + b).toUpperCase();
  }

  modalFormaPagamentoAberto = signal(false);

  abrirModalFormaPagamento(): void {
    this.modalFormaPagamentoAberto.set(true);
  }

  fecharModalFormaPagamento(): void {
    this.modalFormaPagamentoAberto.set(false);
  }

  private paletaFormaPagamento = ['#1754cf', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4'];

  formaPagamentoChartData = computed(() => {
    const formas = this.resumo()?.vendasPorFormaPagamento ?? [];
    return {
      labels: formas.map(f => f.forma),
      datasets: [{
        data: formas.map(f => f.valor),
        backgroundColor: formas.map((_, i) => this.paletaFormaPagamento[i % this.paletaFormaPagamento.length]),
        borderWidth: 0,
        hoverOffset: 4
      }]
    };
  });

  formaPagamentoChartOptions = computed(() => {
    const corTexto = this.theme.temaAtual() === 'dark' ? '#cbd5e1' : '#475569';
    return {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '65%',
      plugins: {
        legend: {
          display: true,
          position: 'right' as const,
          align: 'center' as const,
          labels: { color: corTexto, usePointStyle: true, boxWidth: 6, boxPadding: 8, font: { size: 11 }, padding: 18 }
        },
        tooltip: {
          callbacks: {
            label: (ctx: { label?: string; parsed: number }) => `${ctx.label}: ${this.formatarReais(ctx.parsed)}`
          }
        }
      }
    };
  });

  modalVendedoresAberto = signal(false);

  abrirModalVendedores(): void {
    this.modalVendedoresAberto.set(true);
  }

  fecharModalVendedores(): void {
    this.modalVendedoresAberto.set(false);
  }

  vendedoresChartLabels = computed(() => {
    const vendedores = this.resumo()?.metaPorVendedor ?? [];
    const primeirosNomes = vendedores.map(v => v.nome.split(' ')[0]);
    return vendedores.map((v, i) => {
      const primeiroNome = primeirosNomes[i];
      const duplicado = primeirosNomes.some((n, j) => j !== i && n === primeiroNome);
      if (!duplicado) return primeiroNome;
      const partes = v.nome.trim().split(/\s+/);
      return partes.length > 1 ? `${primeiroNome} ${partes[1][0]}.` : primeiroNome;
    });
  });

  vendedoresChartDatasets = computed(() => {
    const vendedores = this.resumo()?.metaPorVendedor ?? [];
    return [
      {
        label: 'Vendido',
        data: vendedores.map(v => v.valor),
        color: vendedores.map(v => v.valorMeta == null ? '#1754cf' : this.corHexBarraMeta(v.percentualAtingido ?? 0))
      },
      {
        label: 'Falta pra meta',
        data: vendedores.map(v => v.valorMeta != null ? Math.max(v.valorMeta - v.valor, 0) : 0),
        color: this.theme.temaAtual() === 'dark' ? '#334155' : '#e2e8f0'
      }
    ];
  });

  private corHexBarraMeta(perc: number): string {
    if (perc >= 100) return '#10b981';
    if (perc >= 70) return '#1754cf';
    return '#f59e0b';
  }

  corBarraMeta(perc: number): string {
    if (perc >= 100) return 'bg-emerald-500';
    if (perc >= 70) return 'bg-primary';
    return 'bg-amber-500';
  }

  percentualBarra(atual: number, meta: number): number {
    if (meta <= 0) return 0;
    return Math.min(100, Math.round((atual / meta) * 100));
  }

  curvaAbcModo = signal<'valor' | 'quantidade'>('valor');

  mudarCurvaAbcModo(modo: 'valor' | 'quantidade'): void {
    this.curvaAbcModo.set(modo);
  }

  curvaAbcItens = computed(() => {
    const c = this.resumo()?.curvaAbc;
    if (!c) return [];
    const modo = this.curvaAbcModo();
    if (modo === 'valor') {
      return [
        { rotulo: 'Curva A', valor: c.skusCurvaAValor, cor: 'bg-emerald-500' },
        { rotulo: 'Curva B', valor: c.skusCurvaBValor, cor: 'bg-amber-500' },
        { rotulo: 'Curva C', valor: c.skusCurvaCValor, cor: 'bg-slate-400' }
      ];
    }
    return [
      { rotulo: 'Curva A', valor: c.skusCurvaAQuantidade, cor: 'bg-emerald-500' },
      { rotulo: 'Curva B', valor: c.skusCurvaBQuantidade, cor: 'bg-amber-500' },
      { rotulo: 'Curva C', valor: c.skusCurvaCQuantidade, cor: 'bg-slate-400' }
    ];
  });

  curvaAbcTotal = computed(() => this.curvaAbcItens().reduce((soma, item) => soma + item.valor, 0));

  categoriaPaiSelecionada = signal<string | null>(null);
  subcategorias = signal<CategoriaVenda[] | null>(null);
  carregandoSubcategoria = signal(false);

  categoriaItens = computed<CategoriaVenda[]>(() => this.subcategorias() ?? this.resumo()?.vendasPorCategoria ?? []);
  categoriaLabels = computed(() => this.categoriaItens().map(c => c.categoria));
  categoriaDatasets = computed(() => [{ label: 'Vendas', data: this.categoriaItens().map(c => c.valor), color: '#1754cf' }]);

  aoClicarCategoria(evento: { label: string }): void {
    if (this.categoriaPaiSelecionada()) return;

    this.categoriaPaiSelecionada.set(evento.label);
    this.carregandoSubcategoria.set(true);
    this.vendasService.listarSubcategorias(evento.label).subscribe({
      next: res => {
        this.subcategorias.set(res.dados ?? []);
        this.carregandoSubcategoria.set(false);
      },
      error: err => {
        this.toast.erroServidor(err, 'Não foi possível carregar as subcategorias.');
        this.subcategorias.set([]);
        this.carregandoSubcategoria.set(false);
      }
    });
  }

  voltarCategoriaPai(): void {
    this.categoriaPaiSelecionada.set(null);
    this.subcategorias.set(null);
  }
}
