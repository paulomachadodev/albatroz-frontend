import { Component, computed, effect, inject, input, output } from '@angular/core';

import { ChartModule } from 'primeng/chart';
import { ThemeService } from '../../../core/theme/theme.service';

export interface DatasetGraficoBarras {
  label: string;
  data: number[];
  color: string | string[];
}

@Component({
  selector: 'app-grafico-barras',
  standalone: true,
  imports: [ChartModule],
  templateUrl: './grafico-barras.component.html'
})
export class GraficoBarrasComponent {
  private theme = inject(ThemeService);

  labels = input<string[]>([]);
  datasets = input<DatasetGraficoBarras[]>([]);
  stacked = input<boolean>(false);
  horizontal = input<boolean>(false);
  esconderLabelsEixo = input<boolean>(false);
  formatoValor = input<'numero' | 'reais'>('numero');
  altura = input<string>('192px');
  somenteInteiros = input<boolean>(false);
  detalhes = input<string[]>([]);
  cliquePorColuna = input<boolean>(false);

  barraClicada = output<{ label: string; index: number }>();

  constructor() {
    effect(() => this.theme.temaAtual());
  }

  aoSelecionarDado(evento: { element?: { index: number } }): void {
    if (!this.cliquePorColuna()) this.emitirBarra(evento.element?.index);
  }

  private emitirBarra(indice: number | undefined): void {
    if (indice == null) return;
    const label = this.labels()[indice];
    if (label == null) return;
    this.barraClicada.emit({ label, index: indice });
  }

  private formatar(valor: number): string {
    if (this.formatoValor() === 'reais') {
      if (Math.abs(valor) >= 1000) return `R$${(valor / 1000).toFixed(1)}k`;
      return `R$${Math.round(valor)}`;
    }
    return valor.toLocaleString('pt-BR');
  }

  private acoesDaColuna() {
    return {
      onClick: (_: unknown, elementos: { index: number }[]) => this.emitirBarra(elementos[0]?.index),
      onHover: (evento: { native: Event | null }, elementos: unknown[]) => {
        const tela = evento.native?.target as HTMLElement | undefined;
        if (tela) tela.style.cursor = elementos.length ? 'pointer' : 'default';
      }
    };
  }

  chartData = computed(() => ({
    labels: this.labels(),
    datasets: this.datasets().map(d => ({
      label: d.label,
      data: d.data,
      backgroundColor: d.color,
      hoverBackgroundColor: d.color,
      borderRadius: 4,
      maxBarThickness: 32
    }))
  }));

  chartOptions = computed(() => {
    const escuro = this.theme.temaAtual() === 'dark';
    const corTexto = escuro ? '#cbd5e1' : '#475569';
    const corGrade = escuro ? '#334155' : '#e2e8f0';
    const mostrarLegenda = this.datasets().length > 1;

    const eixoCategoria = { stacked: this.stacked(), ticks: { color: corTexto, font: { size: 10 }, display: !this.esconderLabelsEixo() }, grid: { display: false } };
    const eixoValor = {
      stacked: this.stacked(),
      ticks: {
        color: corTexto,
        font: { size: 10 },
        precision: this.somenteInteiros() ? 0 : undefined,
        callback: (valor: number) => this.formatar(valor)
      },
      grid: { color: corGrade }
    };

    return {
      indexAxis: (this.horizontal() ? 'y' : 'x') as 'x' | 'y',
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 300 },
      interaction: { mode: 'index' as const, intersect: false },
      hover: { mode: 'index' as const, intersect: false },
      ...(this.cliquePorColuna() ? this.acoesDaColuna() : {}),
      plugins: {
        legend: {
          display: mostrarLegenda,
          labels: { color: corTexto, usePointStyle: true, boxWidth: 8 }
        },
        tooltip: {
          callbacks: {
            label: (ctx: { dataset: { label?: string }; parsed: { x: number; y: number } }) =>
              `${ctx.dataset.label ?? ''}: ${this.formatar(this.horizontal() ? ctx.parsed.x : ctx.parsed.y)}`,
            afterBody: (itens: { dataIndex: number }[]) => this.detalhes()[itens[0]?.dataIndex] || []
          }
        }
      },
      scales: this.horizontal()
        ? { x: eixoValor, y: eixoCategoria }
        : { x: eixoCategoria, y: eixoValor }
    };
  });
}
