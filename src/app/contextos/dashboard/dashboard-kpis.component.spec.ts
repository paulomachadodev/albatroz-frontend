import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ToastService } from '../../core/feedback/toast.service';
import { ThemeService } from '../../core/theme/theme.service';
import { VendasService } from '../vendas/services/vendas.service';
import { DashboardComponent } from './dashboard.component';
import { RESUMO } from './valores-ocultos.spec';
import { DashboardService, ResumoPeriodo } from './dashboard.service';

function periodo(parcial: Partial<ResumoPeriodo> = {}): ResumoPeriodo {
  return {
    periodo: 'mes', inicioAtual: '2026-12-01', fimAtual: '2026-12-22',
    inicioAnoPassado: '2025-12-01', fimAnoPassado: '2025-12-22',
    atual: { faturamento: 1500, pedidos: 30, ticketMedio: 50 },
    anoPassado: { faturamento: 1000, pedidos: 40, ticketMedio: 25 },
    ...parcial
  };
}

describe('DashboardComponent cards de periodo', () => {
  const chave = 'albatroz.dashboard.valores-ocultos.99';
  const erroServidor = jasmine.createSpy('erroServidor');

  beforeEach(() => { localStorage.setItem(chave, '0'); erroServidor.calls.reset(); });
  afterEach(() => localStorage.removeItem(chave));

  function abrir(obterResumoPeriodo: (p: string) => unknown) {
    const spy = jasmine.createSpy('obterResumoPeriodo').and.callFake(obterResumoPeriodo);
    TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        { provide: DashboardService, useValue: { obter: () => of({ dados: RESUMO, sucesso: true }), obterResumoPeriodo: spy } },
        { provide: VendasService, useValue: {} },
        { provide: AuthService, useValue: { usuario: () => ({ id: 99, nome: 'Teste' }), temPermissao: () => false } },
        { provide: ToastService, useValue: { erroServidor } },
        { provide: ThemeService, useValue: { temaAtual: () => 'light' } }
      ]
    });
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    const texto = () => ((fixture.nativeElement as HTMLElement).textContent ?? '').replace(/\s+/g, ' ');
    return { fixture, spy, texto };
  }

  it('abre no mes, compara com o ano passado e mostra o intervalo', () => {
    const { spy, texto } = abrir(() => of({ dados: periodo(), sucesso: true }));

    expect(spy).toHaveBeenCalledWith('mes');
    expect(texto()).toContain('Faturamento');
    expect(texto()).toContain('+50.0%');
    expect(texto()).toContain('Mesmo período de 2025:');
    expect(texto()).toContain('01/12 a 22/12/2025');
    expect(texto()).toContain('-25.0%');
  });

  it('hoje mostra so a data do ano passado e troca o periodo sem recarregar o painel', () => {
    const { fixture, spy, texto } = abrir(p => of({
      dados: p === 'dia' ? periodo({ inicioAnoPassado: '2025-12-22', fimAnoPassado: '2025-12-22' }) : periodo(), sucesso: true
    }));

    fixture.componentInstance.mudarPeriodo('dia');
    fixture.detectChanges();

    expect(spy).toHaveBeenCalledWith('dia');
    expect(texto()).toContain('Hoje');
    expect(texto()).toContain('22/12/2025');
    expect(texto()).not.toContain('22/12 a');
  });

  it('com valores ocultos mascara valores, variacao e linha do ano passado', () => {
    localStorage.removeItem(chave);
    const { texto } = abrir(() => of({ dados: periodo(), sucesso: true }));

    expect(texto()).toContain('R$ ••••');
    expect(texto()).not.toContain('1.500');
    expect(texto()).not.toContain('+50.0%');
  });

  it('falha no periodo avisa com toast e nao derruba o risco de ruptura', () => {
    const { texto } = abrir(() => throwError(() => ({ status: 500 })));

    expect(erroServidor).toHaveBeenCalled();
    expect(texto()).toContain('3 produto(s)');
  });
});
