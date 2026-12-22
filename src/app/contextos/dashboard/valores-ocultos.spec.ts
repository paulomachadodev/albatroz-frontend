import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ToastService } from '../../core/feedback/toast.service';
import { ThemeService } from '../../core/theme/theme.service';
import { VendasService } from '../vendas/services/vendas.service';
import { DashboardComponent } from './dashboard.component';
import { DashboardResumo, DashboardService, ResumoPeriodo } from './dashboard.service';
import { ValoresOcultosService } from './valores-ocultos.service';

export const RESUMO: DashboardResumo = {
  faturamentoMes: 12345.67, faturamentoMesAnterior: 10000, pedidosMes: 4321, pedidosMesAnterior: 4000,
  ticketMedioMes: 23.45, produtosEstoqueCritico: 3,
  serieAtual: [{ chave: '2026-12', valor: 12345.67 }], seriePeriodoAnterior: [{ chave: '2025-12', valor: 9000 }],
  ultimasVendas: [],
  meta: {
    valorMeta: 55555, origemMeta: '+20% sobre 12/2025 (R$ 46.295,83)', faturamentoAtual: 12345.67,
    percentualAtingido: 22.2, faturamentoProjetado: 77777, pedidosAtuais: 4321, pedidosProjetados: 5000,
    ticketMedioReal: 23.45, ticketMedioNecessario: 31.11
  },
  metaPorVendedor: [{
    idVendedor: '1', nome: 'Iara Maria', pedidos: 12, valor: 8888, ticketMedio: 44.4, valorMeta: 9999,
    percentualAtingido: 88.9, semVendedor: false, percentualVsMesAnterior: 10
  }],
  vendasPorFormaPagamento: [{ forma: 'Pix', quantidade: 2, valor: 6666, ticketMedio: 3333 }],
  curvaAbc: { skusCurvaAValor: 1, skusCurvaBValor: 2, skusCurvaCValor: 3, skusCurvaAQuantidade: 1, skusCurvaBQuantidade: 2, skusCurvaCQuantidade: 3 },
  contasAPagar: { valorVencido: 1111, quantidadeVencidas: 1, valorVenceHoje: 2222, quantidadeVenceHoje: 1 },
  vendasPorCategoria: [{ categoria: 'Papelaria', valor: 999 }],
  contagemEstoque: { contadosHoje: 1, metaDiaria: 10, percentualAtingido: 10, contadosSemana: 2, metaSemanal: 50, contadosMes: 3, metaMensal: 200 },
  melhoresDiasSemana: [{ nomeDia: 'Sábado', valorTotal: 7654, qtdPedidos: 30 }],
  listasEmConferencia: { total: 0, comPrecoAlterado: 0, comSemEstoque: 0, comPendenciaIa: 0, diasMaisAntiga: 0 },
  listasLiberadasComAviso: { comTrocarSimilar: 0, comItensFaltantes: 0, faltantesJaChegaram: 0 }
};

export const PERIODO: ResumoPeriodo = {
  periodo: 'mes', inicioAtual: '2026-12-01', fimAtual: '2026-12-22',
  inicioAnoPassado: '2025-12-01', fimAnoPassado: '2025-12-22',
  atual: { faturamento: 98765.43, pedidos: 7654, ticketMedio: 12.89 },
  anoPassado: { faturamento: 87654.32, pedidos: 6543, ticketMedio: 13.45 }
};

const SENSIVEIS = ['98.765,43', '87.654,32', '7.654', '6.543', '12,89', '13,45', '12.345,67', '23,45', '4.321', '55.555,00', '46.295,83', '77.777,00', '31,11', '7.654,00', 'Sábado', '1.111,00', '2.222,00', '8.888', '6.666'];

describe('Valores ocultos do dashboard', () => {
  const usuario = signal<{ id: number; nome: string } | null>({ id: 501, nome: 'Paula' });
  const limpar = () => [501, 502].forEach(id => localStorage.removeItem(`albatroz.dashboard.valores-ocultos.${id}`));

  beforeEach(() => {
    usuario.set({ id: 501, nome: 'Paula' });
    limpar();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { usuario, temPermissao: () => true } },
        { provide: ThemeService, useValue: { temaAtual: () => 'light' } },
        { provide: ToastService, useValue: { erroServidor: () => undefined } },
        { provide: DashboardService, useValue: { obter: () => of({ sucesso: true, dados: RESUMO }), obterResumoPeriodo: () => of({ sucesso: true, dados: PERIODO }) } },
        { provide: VendasService, useValue: {} }
      ]
    });
  });

  afterEach(limpar);

  const texto = (fixture: ComponentFixture<DashboardComponent>) => (fixture.nativeElement as HTMLElement).textContent ?? '';
  const graficos = (fixture: ComponentFixture<DashboardComponent>) => (fixture.nativeElement as HTMLElement).querySelectorAll('p-chart').length;

  it('comeca oculto na primeira vez e lembra a escolha por usuario', () => {
    const valores = TestBed.inject(ValoresOcultosService);
    expect(valores.ocultos()).toBeTrue();

    valores.alternar();
    expect(valores.ocultos()).toBeFalse();
    expect(localStorage.getItem('albatroz.dashboard.valores-ocultos.501')).toBe('0');

    usuario.set({ id: 502, nome: 'Iara' });
    expect(valores.ocultos()).toBeTrue();

    usuario.set({ id: 501, nome: 'Paula' });
    expect(valores.ocultos()).toBeFalse();
  });

  it('nao coloca valor nem grafico no DOM desde a primeira renderizacao', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    SENSIVEIS.forEach(valor => expect(texto(fixture)).not.toContain(valor));
    expect(texto(fixture)).toContain('R$ ••••');
    expect(graficos(fixture)).toBe(0);
  });

  it('o botao do olho mostra e volta a esconder', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    const olho = () => (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('app-botao-valores-ocultos button')!;

    expect(olho().getAttribute('aria-label')).toBe('Mostrar valores');
    olho().click();
    fixture.detectChanges();
    expect(texto(fixture)).toContain('12.345,67');
    expect(texto(fixture)).toContain('Sábado');
    expect(graficos(fixture)).toBeGreaterThan(0);

    olho().click();
    fixture.detectChanges();
    expect(texto(fixture)).not.toContain('12.345,67');
    expect(graficos(fixture)).toBe(0);
  });
});
