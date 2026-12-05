import { DecimalPipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ChartModule } from 'primeng/chart';
import { interval } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { ToastService } from '../../../core/feedback/toast.service';
import { ThemeService } from '../../../core/theme/theme.service';
import { MoedaPipe } from '../../../shared/pipes/formatacao.pipes';
import { REAIS_OCULTOS, ValoresOcultosService } from '../valores-ocultos.service';
import { Corredor, MENSAGEM_DO_RITMO, PainelVendedor } from './painel-vendedor.model';
import { PainelVendedorService } from './painel-vendedor.service';

const INTERVALO_DE_ATUALIZACAO_MS = 5 * 60 * 1000;

interface DegrauDoPodio {
  corredor: Corredor;
  medalha: string;
  destaque: boolean;
}

@Component({
  selector: 'app-painel-vendedor',
  standalone: true,
  imports: [DecimalPipe, RouterLink, ChartModule, MoedaPipe],
  templateUrl: './painel-vendedor.component.html',
  host: { class: 'block' }
})
export class PainelVendedorComponent implements OnInit {
  private readonly servico = inject(PainelVendedorService);
  private readonly toast = inject(ToastService);
  private readonly theme = inject(ThemeService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly ocultos = inject(ValoresOcultosService).ocultos;
  readonly reaisOcultos = REAIS_OCULTOS;

  carregando = signal(true);
  painel = signal<PainelVendedor | null>(null);

  readonly podeAbrirListas = this.auth.temPermissao('cotacoes:ler');

  podio = computed<DegrauDoPodio[]>(() => {
    const [primeiro, segundo, terceiro] = this.painel()?.corrida?.classificados ?? [];
    return [
      { corredor: segundo, medalha: 'text-3xl text-slate-400', destaque: false },
      { corredor: primeiro, medalha: 'text-4xl text-amber-400', destaque: true },
      { corredor: terceiro, medalha: 'text-3xl text-orange-700', destaque: false }
    ].filter(degrau => !!degrau.corredor);
  });

  demaisClassificados = computed(() => (this.painel()?.corrida?.classificados ?? []).slice(3));

  mensagemDaMeta = computed(() => {
    const meta = this.painel()?.minhaMeta;
    return meta ? MENSAGEM_DO_RITMO[meta.ritmo] : '';
  });

  dadosDoRitmo = computed(() => {
    const pontos = this.painel()?.ritmo ?? [];
    const corEsperado = this.theme.temaAtual() === 'dark' ? '#475569' : '#cbd5e1';
    return {
      labels: pontos.map(p => String(p.dia)),
      datasets: [
        {
          label: 'Você',
          data: pontos.map(p => p.realizado),
          borderColor: '#1754cf',
          backgroundColor: 'rgba(23, 84, 207, 0.12)',
          fill: true,
          tension: 0.35,
          pointRadius: 2
        },
        {
          label: 'Ritmo para bater a meta',
          data: pontos.map(p => p.esperado),
          borderColor: corEsperado,
          backgroundColor: 'transparent',
          borderDash: [5, 4],
          fill: false,
          pointRadius: 0
        }
      ]
    };
  });

  opcoesDoRitmo = computed(() => {
    const escuro = this.theme.temaAtual() === 'dark';
    const corTexto = escuro ? '#94a3b8' : '#64748b';
    const corGrade = escuro ? '#1e293b' : '#f1f5f9';
    return {
      maintainAspectRatio: false,
      responsive: true,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: true, position: 'bottom', labels: { color: corTexto, usePointStyle: true, boxWidth: 8 } },
        tooltip: {
          callbacks: {
            label: (ctx: { dataset: { label?: string }; parsed: { y: number } }) =>
              `${ctx.dataset.label}: ${ctx.parsed.y.toLocaleString('pt-BR')}%`
          }
        }
      },
      scales: {
        x: { ticks: { color: corTexto }, grid: { display: false } },
        y: { beginAtZero: true, ticks: { color: corTexto, callback: (v: number) => `${v}%` }, grid: { color: corGrade } }
      }
    };
  });

  ngOnInit() {
    this.carregar();
    interval(INTERVALO_DE_ATUALIZACAO_MS)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.carregar());
  }

  private carregar() {
    this.servico.obter().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: res => {
        this.painel.set(res.dados ?? null);
        this.carregando.set(false);
      },
      error: err => {
        this.carregando.set(false);
        if (!this.painel()) this.toast.erroServidor(err, 'Não foi possível carregar o painel.');
      }
    });
  }

  horaDaAtualizacao(valor: string): string {
    return new Date(valor).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }

  largura(parte: number, total: number): number {
    return total > 0 ? Math.min(100, (parte / total) * 100) : 0;
  }
}
