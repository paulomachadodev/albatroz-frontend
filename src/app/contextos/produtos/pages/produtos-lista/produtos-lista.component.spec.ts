import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, EMPTY } from 'rxjs';
import { ProdutosListaComponent } from './produtos-lista.component';
import { ProdutosService } from '../../services/produtos.service';
import { MarcasService } from '../../services/marcas.service';
import { ContatosService } from '../../../cadastros/contatos/services/contatos.service';
import { EnvioImagensProdutoService } from '../../services/envio-imagens-produto.service';
import { AuthService } from '../../../../core/auth/auth.service';
import { ToastService } from '../../../../core/feedback/toast.service';
import { ConfirmService } from '../../../../core/feedback/confirm.service';

describe('ProdutosListaComponent: filtro de categoria', () => {
  const categorias = ['Armarinho', 'Papelaria -> Cadernos'];
  let service: jasmine.SpyObj<ProdutosService>;

  beforeEach(() => {
    service = jasmine.createSpyObj<ProdutosService>('ProdutosService', ['listar', 'listarSelecao']);
    service.estadoLista = null;
    service.listar.and.returnValue(of({ sucesso: true }) as never);
    service.listarSelecao.and.returnValue(of({ sucesso: true, dados: [] }) as never);

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ProdutosService, useValue: service },
        { provide: MarcasService, useValue: {} },
        { provide: ContatosService, useValue: {} },
        { provide: EnvioImagensProdutoService, useValue: { alteradas$: EMPTY } },
        { provide: AuthService, useValue: { temPermissao: () => true } },
        { provide: ToastService, useValue: {} },
        { provide: ConfirmService, useValue: {} }
      ]
    });
  });

  function criar(): ProdutosListaComponent {
    const tela = TestBed.runInInjectionContext(() => new ProdutosListaComponent(
      TestBed.inject(ProdutosService),
      TestBed.inject(MarcasService),
      TestBed.inject(ContatosService),
      TestBed.inject(ToastService),
      TestBed.inject(ConfirmService),
      null as never
    ));
    tela.ngOnInit();
    return tela;
  }

  function ultimoFiltroListado() {
    return service.listar.calls.mostRecent().args[1];
  }

  it('envia as categorias escolhidas ao filtrar e ao selecionar todos', () => {
    const tela = criar();
    tela.categoriasSelecionadas = categorias;

    tela.aplicarFiltros();
    tela.aoAlternarTodos(true);

    expect(ultimoFiltroListado()?.categoriasRaiz).toEqual(categorias);
    expect(service.listarSelecao.calls.mostRecent().args[0].categoriasRaiz).toEqual(categorias);
  });

  it('não envia o filtro quando nenhuma categoria está marcada', () => {
    const tela = criar();

    tela.aplicarFiltros();

    expect(ultimoFiltroListado()?.categoriasRaiz).toBeUndefined();
  });

  it('restaura as categorias ao voltar para a listagem', () => {
    service.estadoLista = { filtro: { categoriasRaiz: categorias }, pagina: 2, tamanhoPagina: 50 };

    const tela = criar();

    expect(tela.categoriasSelecionadas).toEqual(categorias);
    expect(ultimoFiltroListado()?.categoriasRaiz).toEqual(categorias);
  });

  it('limpa as categorias junto com os outros filtros', () => {
    const tela = criar();
    tela.categoriasSelecionadas = categorias;
    tela.aplicarFiltros();

    tela.limparFiltros();

    expect(tela.categoriasSelecionadas).toEqual([]);
    expect(ultimoFiltroListado()?.categoriasRaiz).toBeUndefined();
  });
});
