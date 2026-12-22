import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ListaDetalheComponent } from './lista-detalhe.component';
import { ListasEscolaresService } from '../../services/listas-escolares.service';
import { EscolasService } from '../../../../cadastros/escolas/services/escolas.service';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { ConfirmService } from '../../../../../core/feedback/confirm.service';
import { ListaEscolarDetalhe, ListaEscolarItem } from '../../models/lista-escolar.model';
import { MotivoReconferenciaItem, StatusItemListaEscolar, StatusListaEscolar } from '../../models/lista-escolar-status';
import { AvisoListaEscolar, MotivoRever, itemDoAviso, motivoPrincipalParaRever, precisaRever } from '../../models/lista-escolar-revisao';

function item(parcial: Partial<ListaEscolarItem> = {}): ListaEscolarItem {
  return {
    id: 1, descricaoNaLista: 'Caderno', quantidade: 1,
    statusItem: StatusItemListaEscolar.Encontrado, liberado: false, pendenteRevisao: false,
    ...parcial
  };
}

function detalhe(status: StatusListaEscolar, itens: ListaEscolarItem[] = [item()]): ListaEscolarDetalhe {
  return { id: 7, status, itens };
}

describe('regra de precisa rever', () => {
  it('item normal nao precisa rever', () => {
    expect(precisaRever(item())).toBeFalse();
    expect(motivoPrincipalParaRever(item())).toBeNull();
  });

  it('sem estoque ou estoque insuficiente pede trocar por similar (aviso 1)', () => {
    const semEstoque = item({ statusItem: StatusItemListaEscolar.SemEstoque });
    const insuficiente = item({ motivoReconferencia: MotivoReconferenciaItem.EstoqueInsuficiente });
    expect(motivoPrincipalParaRever(semEstoque)).toBe(MotivoRever.TrocarSimilar);
    expect(motivoPrincipalParaRever(insuficiente)).toBe(MotivoRever.TrocarSimilar);
    expect(itemDoAviso(semEstoque, AvisoListaEscolar.TrocarSimilar)).toBeTrue();
    expect(itemDoAviso(semEstoque, AvisoListaEscolar.EmFalta)).toBeFalse();
  });

  it('nao temos pede rever em falta (aviso 2)', () => {
    const faltando = item({ statusItem: StatusItemListaEscolar.NaoTemos, liberado: true });
    expect(motivoPrincipalParaRever(faltando)).toBe(MotivoRever.EmFalta);
    expect(itemDoAviso(faltando, AvisoListaEscolar.EmFalta)).toBeTrue();
  });

  it('preco alterado e pendencia da leitura entram no aviso 3', () => {
    const preco = item({ motivoReconferencia: MotivoReconferenciaItem.PrecoAlterado });
    const pendente = item({ pendenteRevisao: true });
    expect(motivoPrincipalParaRever(preco)).toBe(MotivoRever.PrecoMudou);
    expect(motivoPrincipalParaRever(pendente)).toBe(MotivoRever.PendenciaLeitura);
    expect(itemDoAviso(preco, AvisoListaEscolar.AguardandoConferencia)).toBeTrue();
    expect(itemDoAviso(pendente, AvisoListaEscolar.AguardandoConferencia)).toBeTrue();
    expect(itemDoAviso(pendente, AvisoListaEscolar.TrocarSimilar)).toBeFalse();
  });
});

describe('ListaDetalheComponent', () => {
  function criar(lista: ListaEscolarDetalhe, aviso?: string) {
    const service = jasmine.createSpyObj<ListasEscolaresService>('ListasEscolaresService',
      ['obter', 'listarCategorias', 'atualizarItem', 'atualizarLista', 'liberarItem', 'desliberarItem', 'excluirItem', 'adicionarItem']);
    service.obter.and.returnValue(of({ sucesso: true, dados: lista }));
    service.listarCategorias.and.returnValue(of({ sucesso: true, dados: [] }));
    const escolas = jasmine.createSpyObj<EscolasService>('EscolasService', ['listar', 'buscarSeries']);
    escolas.listar.and.returnValue(of({ sucesso: true, dados: { dados: [] } } as any));
    escolas.buscarSeries.and.returnValue(of({ sucesso: true, dados: [] } as any));
    TestBed.configureTestingModule({
      imports: [ListaDetalheComponent],
      providers: [
        provideRouter([]),
        { provide: ListasEscolaresService, useValue: service },
        { provide: EscolasService, useValue: escolas },
        { provide: ToastService, useValue: { sucesso: () => undefined, erroServidor: () => undefined, info: () => undefined } },
        { provide: ConfirmService, useValue: { confirmar: () => Promise.resolve(true) } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: { get: () => '7' },
              queryParamMap: { get: (chave: string) => (chave === 'aviso' ? aviso ?? null : null) }
            }
          }
        }
      ]
    });
    const fixture = TestBed.createComponent(ListaDetalheComponent);
    fixture.detectChanges();
    return { fixture, service, componente: fixture.componentInstance };
  }

  it('trava quando liberada ou liberando e destrava nos demais status', () => {
    const casos: [StatusListaEscolar, boolean][] = [
      [StatusListaEscolar.Liberada, true],
      [StatusListaEscolar.Liberando, true],
      [StatusListaEscolar.Cotada, false],
      [StatusListaEscolar.ReCotada, false]
    ];
    for (const [status, travada] of casos) {
      TestBed.resetTestingModule();
      const { componente } = criar(detalhe(status));
      expect(componente.listaTravada()).toBe(travada);
    }
  });

  it('lista liberada mostra a faixa e desabilita os controles de edicao', () => {
    const { fixture } = criar(detalhe(StatusListaEscolar.Liberada));
    const html = fixture.nativeElement as HTMLElement;
    expect(html.textContent).toContain('Lista liberada e travada. Clique em Editar lista para alterar.');
    expect(html.querySelector<HTMLInputElement>('input[list="categorias-lista"]')!.disabled).toBeTrue();
    expect(html.querySelector<HTMLInputElement>('input[type="number"]')!.disabled).toBeTrue();
  });

  it('lista em edicao nao mostra a faixa e libera os controles', () => {
    const { fixture } = criar(detalhe(StatusListaEscolar.ReCotada));
    const html = fixture.nativeElement as HTMLElement;
    expect(html.textContent).not.toContain('Lista liberada e travada');
    expect(html.querySelector<HTMLInputElement>('input[type="number"]')!.disabled).toBeFalse();
  });

  it('handlers nao chamam a API com a lista travada', () => {
    const { service, componente } = criar(detalhe(StatusListaEscolar.Liberada));
    const it1 = componente.lista()!.itens[0];
    componente.alterarQuantidade(it1, 3);
    componente.alterarCategoria(it1, 'Outra');
    componente.liberarItem(it1);
    componente.desliberarItem(it1);
    componente.marcarNaoTemos(it1);
    componente.marcarNaoVendemos(it1);
    componente.salvarEscolaSerie();
    componente.abrirNovoItem();
    expect(service.atualizarItem).not.toHaveBeenCalled();
    expect(service.liberarItem).not.toHaveBeenCalled();
    expect(service.desliberarItem).not.toHaveBeenCalled();
    expect(service.atualizarLista).not.toHaveBeenCalled();
    expect(componente.incluindoItem()).toBeFalse();
  });

  it('mostra o selo Rever na linha e destaca o item do aviso', () => {
    const itens = [
      item({ id: 1 }),
      item({ id: 2, statusItem: StatusItemListaEscolar.NaoTemos, liberado: true }),
      item({ id: 3, statusItem: StatusItemListaEscolar.SemEstoque, liberado: true })
    ];
    const { fixture } = criar(detalhe(StatusListaEscolar.Liberada, itens), '2');
    const html = fixture.nativeElement as HTMLElement;
    expect(html.querySelector('#item-1')!.textContent).not.toContain('Rever');
    expect(html.querySelector('#item-2')!.textContent).toContain('Rever: em falta');
    expect(html.querySelector('#item-3')!.textContent).toContain('Rever: trocar por similar');
    expect(html.querySelector('#item-2')!.classList).toContain('bg-amber-100');
    expect(html.querySelector('#item-3')!.classList).not.toContain('bg-amber-100');
    expect(html.querySelector('#item-3')!.classList).toContain('bg-amber-50');
  });
});
