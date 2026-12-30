import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { DiagnosticoSeoComponent } from './diagnostico-seo.component';
import { ProdutosService } from '../../services/produtos.service';
import { ToastService } from '../../../../core/feedback/toast.service';

describe('DiagnosticoSeoComponent', () => {
  let servico: jasmine.SpyObj<ProdutosService>;
  let toast: jasmine.SpyObj<ToastService>;

  beforeEach(() => {
    servico = jasmine.createSpyObj<ProdutosService>('ProdutosService', ['obterDiagnosticoSeo']);
    toast = jasmine.createSpyObj<ToastService>('ToastService', ['erro']);
    servico.obterDiagnosticoSeo.and.returnValue(of({
      sucesso: true,
      dados: {
        totalProdutos: 2,
        semPendencias: 1,
        comPendencias: 1,
        pendencias: [{ codigo: 'Titulo', quantidade: 1 }],
        produtos: {
          dados: [{ id: 1, nome: 'Lápis', codigo: '001', temGtinErpValido: true, pendencias: ['Titulo'] }],
          paginaAtual: 1,
          totalPaginas: 1,
          totalRegistros: 2,
          registrosPorPagina: 10
        }
      }
    }));
    TestBed.configureTestingModule({
      providers: [
        { provide: ProdutosService, useValue: servico },
        { provide: ToastService, useValue: toast }
      ]
    });
  });

  it('apresenta dados agregados e pendências dos produtos', () => {
    const tela = TestBed.runInInjectionContext(() => new DiagnosticoSeoComponent());

    tela.ngOnInit();

    expect(tela.diagnostico()?.totalProdutos).toBe(2);
    expect(tela.itens()[0].pendencias).toEqual(['Titulo']);
    expect(tela.rotulo('Titulo')).toBe('Título SEO ausente');
    expect(tela.carregando()).toBeFalse();
  });

  it('volta à primeira página ao mudar o tamanho', () => {
    const tela = TestBed.runInInjectionContext(() => new DiagnosticoSeoComponent());

    tela.mudarTamanho(50);

    expect(servico.obterDiagnosticoSeo).toHaveBeenCalledWith({ pagina: 1, tamanho: 50 });
  });

  it('apresenta falha em vez de confundir erro com catálogo vazio', () => {
    servico.obterDiagnosticoSeo.and.returnValue(throwError(() => new Error('rede')));
    const tela = TestBed.runInInjectionContext(() => new DiagnosticoSeoComponent());

    tela.carregar();

    expect(tela.falhou()).toBeTrue();
    expect(tela.carregando()).toBeFalse();
    expect(toast.erro).toHaveBeenCalledWith('Não foi possível carregar o diagnóstico SEO.');
  });
});
