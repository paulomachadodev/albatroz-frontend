import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { ToastService } from '../../../core/feedback/toast.service';
import { ThemeService } from '../../../core/theme/theme.service';
import { PainelVendedorComponent } from './painel-vendedor.component';
import { PainelVendedor, RitmoDaMeta } from './painel-vendedor.model';
import { PainelVendedorService } from './painel-vendedor.service';

const corredor = (posicao: number, nome: string, percentual: number, ehVoce = false) =>
  ({ posicao, nome, percentual, vendas: 10 * posicao, percentualQueFaltaNoTicket: 12, ehVoce });

function painel(parcial: Partial<PainelVendedor> = {}): PainelVendedor {
  return {
    nomeDoVendedor: 'Iara Maria', temMeta: true, vendasAtualizadasEm: '2026-12-15T15:00:00Z',
    minhaMeta: { percentual: 62.4, ritmo: RitmoDaMeta.NoRitmo },
    ticket: { ideal: 25.89, percentualQueFalta: 11 },
    corrida: {
      classificados: [corredor(1, 'Patricia Domingues', 80), corredor(2, 'Iara Maria', 62.4, true),
        corredor(3, 'Paula Pereira', 50), corredor(4, 'Cauã Santos', 40)],
      semMeta: [], pontosParaPassar: 17.6, nomeDeQuemEstaNaFrente: 'Patricia Domingues'
    },
    hoje: { vendas: 5, percentualQueFaltaNoTicket: 0 },
    itensPorVenda: { meus: 2.36, equipe: 2.3 },
    ritmo: [{ dia: 1, realizado: 4, esperado: 3.7 }],
    semVendedor: { percentual: 23.2, percentualNoMesAnterior: 25 },
    contagemEstoque: null, listasEmConferencia: null, listasLiberadasComAviso: null,
    ...parcial
  };
}

describe('PainelVendedorComponent', () => {
  const chaveDaPreferencia = 'albatroz.dashboard.valores-ocultos.99';

  beforeEach(() => localStorage.setItem(chaveDaPreferencia, '0'));
  afterEach(() => localStorage.removeItem(chaveDaPreferencia));

  async function abrir(dados: PainelVendedor): Promise<string> {
    await TestBed.configureTestingModule({
      imports: [PainelVendedorComponent],
      providers: [
        provideRouter([]),
        { provide: PainelVendedorService, useValue: { obter: () => of({ dados, sucesso: true }) } },
        { provide: AuthService, useValue: { usuario: () => ({ id: 99 }), temPermissao: () => false } },
        { provide: ToastService, useValue: { erroServidor: () => undefined } },
        { provide: ThemeService, useValue: { temaAtual: () => 'light' } }
      ]
    }).compileComponents();
    const fixture = TestBed.createComponent(PainelVendedorComponent);
    fixture.detectChanges();
    return ((fixture.nativeElement as HTMLElement).textContent ?? '').replace(/\s+/g, ' ');
  }

  it('mostra meta, podio com todos e o alerta de vendas sem vendedor', async () => {
    const texto = await abrir(painel());

    expect(texto).toContain('Você está indo muito bem');
    expect(texto).toContain('menos vendas sem vendedor');
    expect(texto).toContain('para você passar Patricia Domingues');
    ['Patricia Domingues', 'Iara Maria (você)', 'Paula Pereira', 'Cauã Santos']
      .forEach(nome => expect(texto).toContain(nome));
  });

  it('o unico valor em reais e o ticket ideal', async () => {
    const texto = await abrir(painel());

    expect(texto.match(/R\$/g)?.length).toBe(1);
    expect(texto).toContain('Faltam 11% para o seu ticket alcançar o ideal.');
  });

  it('com valores ocultos mascara o ticket ideal', async () => {
    localStorage.removeItem(chaveDaPreferencia);

    const texto = await abrir(painel());

    expect(texto).toContain('R$ ••••');
    expect(texto).not.toContain('25,89');
  });

  it('acesso sem vendedor avisa e nao mostra meta pessoal', async () => {
    const texto = await abrir(painel({ nomeDoVendedor: null, temMeta: false, minhaMeta: null, ritmo: null, hoje: null }));

    expect(texto).toContain('não está ligado a um vendedor');
    expect(texto).not.toContain('Minha meta do mês');
  });
});
