import { TestBed, discardPeriodicTasks, fakeAsync, tick } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { DomSanitizer } from '@angular/platform-browser';
import { BehaviorSubject, Observable, Subject, of, throwError } from 'rxjs';
import {
  INTERVALO_CONFERENCIA_ENRIQUECIMENTO_MS,
  ProdutosDetalheComponent,
  TEMPO_LIMITE_CONFERENCIA_ENRIQUECIMENTO_MS
} from './produtos-detalhe.component';
import { SEM_CARREGAMENTO_DE_PAGINA } from '../../../../core/carregamento/carregamento-pagina.interceptor';
import { ProdutosService } from '../../services/produtos.service';
import { MarcasService } from '../../services/marcas.service';
import { ContatosService } from '../../../cadastros/contatos/services/contatos.service';
import { ToastService } from '../../../../core/feedback/toast.service';
import { ConfirmService } from '../../../../core/feedback/confirm.service';
import { ThemeService } from '../../../../core/theme/theme.service';
import { AuthService } from '../../../../core/auth/auth.service';
import { MarketplaceProduto, ProdutoDetalhe, ProdutoEnriquecimento } from '../../models/produto.model';
import { Resultado } from '../../../../core/models';

const ABAS_DE_LEITURA = ['geral', 'complementos', 'web', 'fiscal', 'preco', 'fornecedores', 'analise', 'variacoes', 'estoque']
  .map(aba => `produtos_${aba}:ler`);
const PERMISSOES_VENDEDOR = [...ABAS_DE_LEITURA, 'produtos_web:editar'];
const PERMISSOES_COMPLETAS = [...PERMISSOES_VENDEDOR, 'produtos_complementos:editar', 'produtos_fiscal:editar', 'produtos_fornecedores:editar'];

function produtoDeTeste(): ProdutoDetalhe {
  return {
    id: 10, codigo: 'A1', nome: 'Caderno', tipo: 'simples', situacao: 'A', quantidadePorCaixa: 12,
    fornecedores: [{ id: 5, nomeFornecedor: 'Fornecedor', codigoNoFornecedor: 'X1', principal: true }],
    imagens: [], variacoes: [], itensKit: [], precos: []
  } as unknown as ProdutoDetalhe;
}

function criarProdutos(): jasmine.SpyObj<ProdutosService> {
  const produtos = jasmine.createSpyObj<ProdutosService>('ProdutosService', [
    'obter', 'obterEnriquecimento', 'listarMarketplaces', 'obterTributacao', 'listarListasPreco', 'obterAnalise', 'obterEstoque',
    'atualizarDadosErp', 'atualizarEnriquecimento', 'atualizarFornecedor', 'atualizarTributacao', 'excluirImagem',
    'excluirTodasImagens', 'uploadImagemPorUrl', 'uploadImagem', 'definirMarketplace', 'reenriquecer', 'adicionarFornecedor',
    'removerFornecedor', 'buscarCategoriasGoogle'
  ]);
  produtos.obter.and.callFake(() => of({ sucesso: true, dados: produtoDeTeste() }));
  produtos.obterEnriquecimento.and.callFake(() => of({ sucesso: true, dados: { seoTitle: 'Título', tag: [], sinonimos: [] } }) as never);
  produtos.listarMarketplaces.and.returnValue(of({ sucesso: true, dados: [] }));
  produtos.obterTributacao.and.callFake(() => of({ sucesso: true, dados: { tribCfop: '5102' } }) as never);
  produtos.listarListasPreco.and.returnValue(of({ sucesso: true, dados: [] }));
  produtos.obterAnalise.and.returnValue(of({ sucesso: true }));
  produtos.obterEstoque.and.returnValue(of({ sucesso: true }));
  produtos.atualizarDadosErp.and.returnValue(of({ sucesso: true }) as never);
  produtos.atualizarEnriquecimento.and.returnValue(of({ sucesso: true }) as never);
  produtos.atualizarFornecedor.and.returnValue(of({ sucesso: true }) as never);
  produtos.atualizarTributacao.and.returnValue(of({ sucesso: true }) as never);
  return produtos;
}

function configurar(produtos: ProdutosService, permissoes: string[], toast: ToastService, confirmar: ConfirmService, aba: string | null,
  parametros: Observable<unknown> = of(convertToParamMap({ id: '10' }))) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: parametros, snapshot: { queryParamMap: convertToParamMap(aba ? { aba } : {}) } } },
      { provide: ProdutosService, useValue: produtos },
      { provide: MarcasService, useValue: {} },
      { provide: ContatosService, useValue: {} },
      { provide: ToastService, useValue: toast },
      { provide: ConfirmService, useValue: confirmar },
      { provide: ThemeService, useValue: { temaAtual: () => 'light' } },
      { provide: AuthService, useValue: { temPermissao: (chave: string) => permissoes.includes(chave) } }
    ]
  });
}

function criarComponente(produtos: ProdutosService): ProdutosDetalheComponent {
  return TestBed.runInInjectionContext(() => new ProdutosDetalheComponent(
    TestBed.inject(ActivatedRoute), { navigate: () => Promise.resolve(true) } as unknown as Router, produtos,
    {} as MarcasService, {} as ContatosService, TestBed.inject(ToastService), TestBed.inject(ConfirmService),
    TestBed.inject(ThemeService), TestBed.inject(DomSanitizer)
  ));
}

describe('ProdutosDetalheComponent exclusao de imagens', () => {
  let componente: ProdutosDetalheComponent;
  let produtos: jasmine.SpyObj<ProdutosService>;
  let confirmar: jasmine.SpyObj<ConfirmService>;
  let toast: jasmine.SpyObj<ToastService>;
  let exclusao: Subject<Resultado<void>>;
  const imagens = [
    { id: 20, indice: 1, url: 'foto-1.jpg' },
    { id: 21, indice: 2, url: 'foto-2.jpg' }
  ];

  beforeEach(() => {
    produtos = criarProdutos();
    confirmar = jasmine.createSpyObj<ConfirmService>('ConfirmService', ['confirmar']);
    toast = jasmine.createSpyObj<ToastService>('ToastService', ['sucesso', 'erroServidor', 'erro']);
    confirmar.confirmar.and.resolveTo(true);
    exclusao = new Subject<Resultado<void>>();
    produtos.excluirImagem.and.returnValue(exclusao);
    configurar(produtos, PERMISSOES_VENDEDOR, toast, confirmar, null);
    componente = criarComponente(produtos);
    componente.idProduto = 10;
    componente.produto.set({ id: 10, nome: 'Nome em edicao', imagens: [...imagens] } as ProdutoDetalhe);
  });

  it('remove e renumera a galeria na resposta sem esperar outra consulta nem apagar a edicao', async () => {
    await componente.excluirImagem(imagens[0]);
    expect(componente.excluindoImagemId()).toBe(20);
    expect(componente.produto()?.imagens.length).toBe(2);
    exclusao.next({ sucesso: true });
    expect(componente.produto()?.imagens).toEqual([{ ...imagens[1], indice: 1 }]);
    expect(componente.produto()?.nome).toBe('Nome em edicao');
    expect(componente.excluindoImagemId()).toBeNull();
    expect(produtos.obter).not.toHaveBeenCalled();
  });

  it('reconcilia somente a galeria quando a API falha depois de remover a imagem', async () => {
    produtos.obter.and.returnValue(of({ sucesso: true, dados: { id: 10, nome: 'Nome salvo', imagens: [imagens[1]] } as ProdutoDetalhe }));
    await componente.excluirImagem(imagens[0]);
    exclusao.error(new Error('Falha externa'));
    expect(componente.produto()?.imagens).toEqual([imagens[1]]);
    expect(componente.produto()?.nome).toBe('Nome em edicao');
    expect(toast.erroServidor).toHaveBeenCalled();
  });

  it('impede duas exclusoes simultaneas', async () => {
    await componente.excluirImagem(imagens[0]);
    await componente.excluirImagem(imagens[1]);
    expect(produtos.excluirImagem).toHaveBeenCalledTimes(1);
  });

  it('nao altera outro produto quando a resposta chega depois de navegar', async () => {
    await componente.excluirImagem(imagens[0]);
    componente.idProduto = 11;
    componente.produto.set({ id: 11, nome: 'Outro produto', imagens: [...imagens] } as ProdutoDetalhe);
    exclusao.next({ sucesso: true });
    expect(componente.produto()?.id).toBe(11);
    expect(componente.produto()?.imagens.length).toBe(2);
  });

  it('preserva a galeria quando a exclusao e cancelada', async () => {
    confirmar.confirmar.and.resolveTo(false);
    await componente.excluirImagem(imagens[0]);
    expect(produtos.excluirImagem).not.toHaveBeenCalled();
    expect(componente.produto()?.imagens.length).toBe(2);
  });
});

describe('ProdutosDetalheComponent permissoes por aba', () => {
  let produtos: jasmine.SpyObj<ProdutosService>;
  let confirmar: jasmine.SpyObj<ConfirmService>;
  let toast: jasmine.SpyObj<ToastService>;

  beforeEach(() => {
    produtos = criarProdutos();
    confirmar = jasmine.createSpyObj<ConfirmService>('ConfirmService', ['confirmar']);
    confirmar.confirmar.and.resolveTo(true);
    toast = jasmine.createSpyObj<ToastService>('ToastService', ['sucesso', 'erroServidor', 'erro']);
  });

  function abrir(permissoes: string[], aba: string | null = null): ProdutosDetalheComponent {
    configurar(produtos, permissoes, toast, confirmar, aba);
    const componente = criarComponente(produtos);
    componente.ngOnInit();
    return componente;
  }

  function nenhumaGravacaoAlem(permitida?: jasmine.Spy) {
    for (const gravacao of [produtos.atualizarDadosErp, produtos.atualizarEnriquecimento, produtos.atualizarFornecedor, produtos.atualizarTributacao]) {
      if (gravacao !== permitida) expect(gravacao).not.toHaveBeenCalled();
    }
  }

  it('mostra somente as abas com leitura e troca a aba proibida pela primeira permitida', () => {
    const componente = abrir(['produtos_complementos:ler', 'produtos_preco:ler'], 'web');
    expect(componente.abasVisiveis()).toEqual(['complementos', 'preco']);
    expect(componente.abaAtiva()).toBe('complementos');
    expect(produtos.obterEnriquecimento).not.toHaveBeenCalled();
    expect(produtos.listarMarketplaces).not.toHaveBeenCalled();
    componente.trocarAba('fiscal');
    expect(componente.abaAtiva()).toBe('complementos');
    expect(produtos.obterTributacao).not.toHaveBeenCalled();
  });

  it('nao seleciona aba nem chama endpoints sem nenhuma permissao de aba', () => {
    const componente = abrir([], 'estoque');
    expect(componente.abaAtiva()).toBeNull();
    expect(produtos.obterEstoque).not.toHaveBeenCalled();
    expect(componente.temAbaEditavel()).toBeFalse();
    componente.ativarEdicao();
    expect(componente.modoEdicao()).toBeFalse();
  });

  it('vendedor salvando a aba web grava somente o enriquecimento', async () => {
    const componente = abrir(PERMISSOES_VENDEDOR, 'web');
    componente.trocarAba('fiscal');
    componente.ativarEdicao();
    expect(componente.editando('web')).toBeTrue();
    expect(componente.editando('fiscal')).toBeFalse();
    expect(componente.editando('complementos')).toBeFalse();
    componente.enriquecimento()!.seoTitle = 'Novo título';
    componente.marcarSujo();
    await componente.finalizarEdicao();
    expect(produtos.atualizarEnriquecimento).toHaveBeenCalledTimes(1);
    nenhumaGravacaoAlem(produtos.atualizarEnriquecimento);
  });

  it('nao grava secao alterada sem permissao de editar', async () => {
    const componente = abrir(PERMISSOES_VENDEDOR, 'fiscal');
    componente.ativarEdicao();
    componente.tribCfop = '6102';
    componente.quantidadePorCaixa = 30;
    componente.codigoPorFornecedor[5] = 'Z9';
    componente.marcarSujo();
    await componente.finalizarEdicao();
    nenhumaGravacaoAlem();
  });

  it('grava somente a secao que o usuario alterou', async () => {
    const componente = abrir(PERMISSOES_COMPLETAS, 'web');
    componente.trocarAba('fiscal');
    componente.ativarEdicao();
    componente.quantidadePorCaixa = 24;
    componente.marcarSujo();
    await componente.finalizarEdicao();
    expect(produtos.atualizarDadosErp).toHaveBeenCalledOnceWith(10, { quantidadePorCaixa: 24 });
    nenhumaGravacaoAlem(produtos.atualizarDadosErp);
  });

  it('grava codigo de fornecedor e tributacao apenas quando mudam', async () => {
    const componente = abrir(PERMISSOES_COMPLETAS, 'fiscal');
    componente.ativarEdicao();
    componente.codigoPorFornecedor[5] = 'Z9';
    componente.marcarSujo();
    await componente.finalizarEdicao();
    expect(produtos.atualizarFornecedor).toHaveBeenCalledOnceWith(10, 5, { codigoNoFornecedor: 'Z9' });
    nenhumaGravacaoAlem(produtos.atualizarFornecedor);
  });

  it('bloqueia fotos, marketplaces e reenriquecimento sem editar a aba web', async () => {
    const componente = abrir(ABAS_DE_LEITURA, 'web');
    componente.urlImagem = 'https://exemplo/foto.jpg';
    componente.enviarPorUrl();
    await componente.excluirImagem({ id: 1, indice: 1, url: 'a.jpg' });
    await componente.excluirTodasImagens();
    await componente.reenriquecerViaIa();
    componente.alternarMarketplace({ codigo: 'google', nome: 'Google', habilitado: false } as never);
    expect(produtos.uploadImagemPorUrl).not.toHaveBeenCalled();
    expect(produtos.excluirImagem).not.toHaveBeenCalled();
    expect(produtos.excluirTodasImagens).not.toHaveBeenCalled();
    expect(produtos.reenriquecer).not.toHaveBeenCalled();
    expect(produtos.definirMarketplace).not.toHaveBeenCalled();
    expect(componente.temAbaEditavel()).toBeFalse();
  });

  it('atualiza o historico quando uma gravacao da certo e outra falha', async () => {
    const componente = abrir(PERMISSOES_COMPLETAS, 'fiscal');
    produtos.atualizarTributacao.and.returnValue(throwError(() => new Error('falha')));
    componente.ativarEdicao();
    componente.quantidadePorCaixa = 24;
    componente.tribCfop = '6102';
    componente.marcarSujo();
    await componente.finalizarEdicao();
    expect(componente.versaoHistorico()).toBe(1);
    expect(componente.modoEdicao()).toBeTrue();
  });

  it('nao atualiza o historico quando todas as gravacoes falham', async () => {
    const componente = abrir(PERMISSOES_COMPLETAS, 'fiscal');
    produtos.atualizarTributacao.and.returnValue(throwError(() => new Error('falha')));
    componente.ativarEdicao();
    componente.tribCfop = '6102';
    componente.marcarSujo();
    await componente.finalizarEdicao();
    expect(componente.versaoHistorico()).toBe(0);
  });

  it('mostra a aba historico somente com a permissao de leitura e sem edicao', () => {
    const componente = abrir(['produtos_geral:ler', 'produtos_historico:ler'], 'historico');
    expect(componente.abasVisiveis()).toEqual(['geral', 'historico']);
    expect(componente.abaAtiva()).toBe('historico');
    expect(componente.rotuloAba('historico')).toBe('Histórico');
    expect(componente.temAbaEditavel()).toBeFalse();
  });

  it('esconde a aba historico sem a permissao', () => {
    const componente = abrir(ABAS_DE_LEITURA, 'historico');
    expect(componente.abasVisiveis()).not.toContain('historico');
    expect(componente.abaAtiva()).not.toBe('historico');
  });

  it('renderiza apenas as abas permitidas e esconde o botao Editar sem aba editavel', async () => {
    configurar(produtos, ['produtos_geral:ler', 'produtos_estoque:ler'], toast, confirmar, 'fiscal');
    const fixture = TestBed.createComponent(ProdutosDetalheComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const elemento = fixture.nativeElement as HTMLElement;
    expect(Array.from(elemento.querySelectorAll('[data-aba]')).map(botao => botao.getAttribute('data-aba'))).toEqual(['geral', 'estoque']);
    expect(Array.from(elemento.querySelectorAll('button')).some(botao => botao.textContent?.includes('Editar'))).toBeFalse();
  });
});

describe('ProdutosDetalheComponent chaves dos canais', () => {
  const canal = (parcial: Partial<MarketplaceProduto>): MarketplaceProduto =>
    ({ codigo: 'google', nome: 'Google', habilitado: false, elegivel: false, desligadoManualmente: false, ...parcial });
  let produtos: jasmine.SpyObj<ProdutosService>;

  beforeEach(() => {
    produtos = criarProdutos();
    produtos.definirMarketplace.and.returnValue(of({ sucesso: true }) as never);
    configurar(produtos, PERMISSOES_VENDEDOR, jasmine.createSpyObj<ToastService>('ToastService', ['erroServidor']),
      jasmine.createSpyObj<ConfirmService>('ConfirmService', ['confirmar']), 'web');
  });

  it('descreve cada estado do canal', () => {
    const componente = criarComponente(produtos);
    expect(componente.estadoCanal(canal({ desligadoManualmente: true, elegivel: true }))).toBe('Desligado por você');
    expect(componente.estadoCanal(canal({ habilitado: true, elegivel: true }))).toBe('Publicado');
    expect(componente.estadoCanal(canal({ elegivel: true }))).toBe('Entra em até 10 minutos');
    const incompleto = canal({ habilitado: true, motivoNaoElegivel: 'Faltando: GTIN' });
    expect(componente.estadoCanal(incompleto)).toBe('Aguardando: GTIN');
    expect(componente.classeEstadoCanal(incompleto)).not.toContain('emerald');
    expect(componente.estadoCanal(canal({ motivoNaoElegivel: 'Faltando: GTIN, preço' }))).toBe('Entra sozinho ao resolver: GTIN, preço');
  });

  it('desliga um canal ligado mesmo sem elegibilidade e religa um desligado', () => {
    const componente = criarComponente(produtos);
    componente.idProduto = 10;
    componente.alternarMarketplace(canal({}));
    expect(produtos.definirMarketplace.calls.mostRecent().args).toEqual([10, 'google', false]);
    componente.alternarMarketplace(canal({ desligadoManualmente: true }));
    expect(produtos.definirMarketplace.calls.mostRecent().args).toEqual([10, 'google', true]);
  });

  it('atualiza o historico ao mudar canal, excluir imagens e reenriquecer', async () => {
    produtos.excluirImagem.and.returnValue(of({ sucesso: true }) as never);
    produtos.excluirTodasImagens.and.returnValue(of({ sucesso: true }) as never);
    produtos.reenriquecer.and.returnValue(of({ sucesso: true }) as never);
    TestBed.inject(ConfirmService);
    const confirmar = TestBed.inject(ConfirmService) as jasmine.SpyObj<ConfirmService>;
    confirmar.confirmar.and.resolveTo(true);
    const toast = TestBed.inject(ToastService);
    toast.sucesso = jasmine.createSpy('sucesso');
    const componente = criarComponente(produtos);
    componente.idProduto = 10;
    componente.alternarMarketplace(canal({}));
    expect(componente.versaoHistorico()).toBe(1);
    await componente.excluirImagem({ id: 1, indice: 1, url: 'a.jpg' } as never);
    expect(componente.versaoHistorico()).toBe(2);
    await componente.excluirTodasImagens();
    expect(componente.versaoHistorico()).toBe(3);
    await componente.reenriquecerViaIa();
    expect(componente.versaoHistorico()).toBe(4);
  });

  it('mostra a chave ligada e habilitada para produto ainda nao elegivel', async () => {
    produtos.listarMarketplaces.and.returnValue(of({ sucesso: true, dados: [
      canal({ motivoNaoElegivel: 'Faltando: sem imagem' }),
      canal({ codigo: 'site', nome: 'Site', desligadoManualmente: true })
    ] }));
    const fixture = TestBed.createComponent(ProdutosDetalheComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const chave = (codigo: string) =>
      (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(`[data-canal="${codigo}"] [role="switch"]`)!;
    expect(chave('google').getAttribute('aria-checked')).toBe('true');
    expect(chave('google').disabled).toBeFalse();
    expect(chave('site').getAttribute('aria-checked')).toBe('false');
  });
});

describe('ProdutosDetalheComponent atualizacao automatica do enriquecimento', () => {
  const CONCLUSAO = 'Enriquecimento por IA concluído.';
  let produtos: jasmine.SpyObj<ProdutosService>;
  let toast: jasmine.SpyObj<ToastService>;
  let parametros: BehaviorSubject<unknown>;
  let visibilidade: DocumentVisibilityState;
  let servidor: ProdutoEnriquecimento | null;

  const enriquecimento = (parcial: Partial<ProdutoEnriquecimento> = {}): ProdutoEnriquecimento =>
    ({ tag: [], sinonimos: [], publicoFaixa: [], publicoGenero: [], ...parcial });
  const semRegistro = () => throwError(() => new HttpErrorResponse({ status: 404 }));
  const resposta = (dados: ProdutoEnriquecimento | null) =>
    (dados ? of({ sucesso: true, dados: structuredClone(dados) }) : semRegistro()) as never;
  const enriquecidoPelaIa = () => enriquecimento({
    seoTitle: 'Título da IA', seoDescription: 'Descrição da IA', tag: ['papel', 'escola'],
    googleProductCategory: 'Office Supplies', enriquecidoEm: '2026-12-07T10:00:00'
  });
  const passarIntervalo = () => tick(INTERVALO_CONFERENCIA_ENRIQUECIMENTO_MS);

  beforeEach(() => {
    visibilidade = 'visible';
    spyOnProperty(document, 'visibilityState', 'get').and.callFake(() => visibilidade);
    servidor = enriquecimento({ seoTitle: 'Título' });
    parametros = new BehaviorSubject<unknown>(convertToParamMap({ id: '10' }));
    produtos = criarProdutos();
    produtos.obterEnriquecimento.and.callFake(() => resposta(servidor));
    toast = jasmine.createSpyObj<ToastService>('ToastService', ['sucesso', 'erroServidor', 'erro']);
  });

  function abrir(permissoes: string[] = PERMISSOES_VENDEDOR, aba = 'web'): ProdutosDetalheComponent {
    configurar(produtos, permissoes, toast, jasmine.createSpyObj<ConfirmService>('ConfirmService', ['confirmar']), aba, parametros);
    const componente = criarComponente(produtos);
    componente.ngOnInit();
    produtos.obterEnriquecimento.calls.reset();
    return componente;
  }

  it('atualiza os campos, canais e historico quando a IA termina, avisando uma unica vez', fakeAsync(() => {
    produtos.listarMarketplaces.and.returnValue(of({ sucesso: true, dados: [{ codigo: 'google' } as MarketplaceProduto] }));
    const componente = abrir();
    produtos.listarMarketplaces.calls.reset();

    passarIntervalo();
    expect(componente.versaoHistorico()).toBe(0);
    expect(produtos.listarMarketplaces).not.toHaveBeenCalled();

    servidor = enriquecidoPelaIa();
    passarIntervalo();

    expect(produtos.obterEnriquecimento.calls.mostRecent().args[1]!.get(SEM_CARREGAMENTO_DE_PAGINA)).toBeTrue();
    expect(componente.enriquecimento()!.seoTitle).toBe('Título da IA');
    expect(componente.tagTexto).toBe('papel, escola');
    expect(componente.categoriaGoogleSelecionada()?.nome).toBe('Office Supplies');
    expect(componente.carregandoEnriquecimento()).toBeFalse();
    expect(componente.sujo()).toBeFalse();
    expect(componente.versaoHistorico()).toBe(1);
    expect(produtos.listarMarketplaces).toHaveBeenCalledTimes(1);

    passarIntervalo();
    expect(toast.sucesso).toHaveBeenCalledOnceWith(CONCLUSAO);
    expect(componente.versaoHistorico()).toBe(1);
    discardPeriodicTasks();
  }));

  it('mostra o enriquecimento de um produto que ainda nao tinha registro', fakeAsync(() => {
    servidor = null;
    const componente = abrir();
    passarIntervalo();
    expect(componente.enriquecimento()).toBeNull();

    servidor = enriquecidoPelaIa();
    passarIntervalo();

    expect(componente.enriquecimento()!.seoDescription).toBe('Descrição da IA');
    expect(componente.sinonimosTexto).toBe('');
    expect(toast.sucesso).toHaveBeenCalledOnceWith(CONCLUSAO);
    expect(toast.erroServidor).not.toHaveBeenCalled();
    discardPeriodicTasks();
  }));

  it('grava mesmo quando a leitura antes de salvar responde que nao ha registro', fakeAsync(() => {
    const componente = abrir();
    componente.ativarEdicao();
    componente.enriquecimento()!.cor = 'Azul';
    componente.marcarSujo();
    servidor = null;

    componente.finalizarEdicao();
    tick();

    expect(produtos.atualizarEnriquecimento).toHaveBeenCalledOnceWith(10, jasmine.objectContaining({ cor: 'Azul', seoTitle: 'Título' }));
    expect(componente.modoEdicao()).toBeFalse();
    expect(toast.erroServidor).not.toHaveBeenCalled();
    discardPeriodicTasks();
  }));

  it('nao sobrescreve lista em digitacao que so ganhou virgula e espaco', fakeAsync(() => {
    servidor = enriquecimento({ tag: ['azul'], sinonimos: ['bloco'], publicoFaixa: ['adulto'], publicoGenero: ['unissex'] });
    const componente = abrir();
    componente.ativarEdicao();
    componente.tagTexto = 'azul, ';
    componente.publicoFaixaTexto = 'adulto, ';
    componente.marcarSujo();

    servidor = enriquecimento({ tag: ['papel'], sinonimos: ['caderneta'], publicoFaixa: ['infantil'], publicoGenero: ['feminino'] });
    passarIntervalo();

    expect(componente.tagTexto).toBe('azul, ');
    expect(componente.publicoFaixaTexto).toBe('adulto, ');
    expect(componente.sinonimosTexto).toBe('caderneta');
    expect(componente.publicoGeneroTexto).toBe('feminino');
    discardPeriodicTasks();
  }));

  it('grava tudo no produto editado quando outro produto e aberto durante o salvamento', fakeAsync(() => {
    const componente = abrir(PERMISSOES_COMPLETAS);
    componente.trocarAba('fiscal');
    componente.ativarEdicao();
    componente.enriquecimento()!.cor = 'Azul';
    componente.codigoPorFornecedor[5] = 'Z9';
    componente.tribCfop = '6102';
    componente.marcarSujo();
    const leitura = new Subject<never>();
    produtos.obterEnriquecimento.and.returnValue(leitura);

    componente.finalizarEdicao();
    parametros.next(convertToParamMap({ id: '11' }));
    componente.ativarEdicao();
    componente.codigoPorFornecedor[5] = 'DO-OUTRO';
    componente.tribCfop = '1111';
    componente.marcarSujo();
    leitura.next({ sucesso: true, dados: enriquecidoPelaIa() } as never);
    leitura.complete();
    tick();

    expect(produtos.atualizarEnriquecimento).toHaveBeenCalledOnceWith(10, jasmine.objectContaining({ cor: 'Azul', seoTitle: 'Título da IA' }));
    expect(produtos.atualizarFornecedor).toHaveBeenCalledOnceWith(10, 5, { codigoNoFornecedor: 'Z9' });
    expect(produtos.atualizarTributacao).toHaveBeenCalledOnceWith(10, jasmine.objectContaining({ tribCfop: '6102' }));
    expect(componente.modoEdicao()).toBeTrue();
    expect(componente.sujo()).toBeTrue();
    expect(componente.produto()!.fornecedores[0].codigoNoFornecedor).toBe('X1');
    discardPeriodicTasks();
  }));

  it('salva uma unica vez com clique duplo em Concluir edicao', fakeAsync(() => {
    const componente = abrir();
    componente.ativarEdicao();
    componente.enriquecimento()!.cor = 'Azul';
    componente.marcarSujo();
    const leitura = new Subject<never>();
    produtos.obterEnriquecimento.and.returnValue(leitura);

    componente.finalizarEdicao();
    componente.finalizarEdicao();
    leitura.next({ sucesso: true, dados: enriquecimento({ seoTitle: 'Título' }) } as never);
    leitura.complete();
    tick();

    expect(produtos.obterEnriquecimento).toHaveBeenCalledTimes(1);
    expect(produtos.atualizarEnriquecimento).toHaveBeenCalledTimes(1);
    expect(toast.sucesso).toHaveBeenCalledOnceWith('Alterações salvas.');
    discardPeriodicTasks();
  }));

  it('nao interrompe a carga de canais pedida pelo usuario nem esconde o erro dela', fakeAsync(() => {
    produtos.listarMarketplaces.and.returnValue(of({ sucesso: true, dados: [{ codigo: 'google' } as MarketplaceProduto] }));
    const componente = abrir();
    const cargaDoUsuario = new Subject<never>();
    produtos.listarMarketplaces.and.returnValue(cargaDoUsuario);
    componente.carregarMarketplaces();
    produtos.listarMarketplaces.calls.reset();

    servidor = enriquecidoPelaIa();
    passarIntervalo();

    expect(produtos.listarMarketplaces).not.toHaveBeenCalled();
    cargaDoUsuario.error(new Error('falha'));
    expect(toast.erroServidor).toHaveBeenCalledTimes(1);
    expect(componente.carregandoMarketplaces()).toBeFalse();
    discardPeriodicTasks();
  }));

  it('preserva o que o usuario digitou e grava o resultado da IA nos demais campos', fakeAsync(() => {
    const componente = abrir();
    componente.ativarEdicao();
    componente.enriquecimento()!.seoTitle = 'Meu título';
    componente.sinonimosTexto = 'bloco, ';
    componente.marcarSujo();

    servidor = enriquecidoPelaIa();
    passarIntervalo();

    expect(componente.enriquecimento()!.seoTitle).toBe('Meu título');
    expect(componente.sinonimosTexto).toBe('bloco, ');
    expect(componente.enriquecimento()!.seoDescription).toBe('Descrição da IA');
    expect(componente.tagTexto).toBe('papel, escola');
    expect(componente.sujo()).toBeTrue();

    componente.finalizarEdicao();
    tick();

    expect(produtos.atualizarEnriquecimento).toHaveBeenCalledOnceWith(10, jasmine.objectContaining({
      seoTitle: 'Meu título', sinonimos: ['bloco'], seoDescription: 'Descrição da IA', tag: ['papel', 'escola'],
      googleProductCategory: 'Office Supplies'
    }));
    tick(5000);
    discardPeriodicTasks();
  }));

  it('nao grava nada quando so o servidor mudou durante a edicao', fakeAsync(() => {
    const componente = abrir();
    componente.ativarEdicao();
    servidor = enriquecidoPelaIa();
    passarIntervalo();

    componente.finalizarEdicao();
    tick();

    expect(componente.sujo()).toBeFalse();
    expect(produtos.atualizarEnriquecimento).not.toHaveBeenCalled();
    discardPeriodicTasks();
  }));

  it('le o servidor antes de salvar para nao apagar a IA que terminou depois da ultima conferencia', fakeAsync(() => {
    const componente = abrir();
    componente.ativarEdicao();
    componente.enriquecimento()!.cor = 'Azul';
    componente.marcarSujo();
    servidor = enriquecidoPelaIa();

    componente.finalizarEdicao();
    tick();

    expect(produtos.atualizarEnriquecimento).toHaveBeenCalledOnceWith(10, jasmine.objectContaining({
      cor: 'Azul', seoTitle: 'Título da IA', tag: ['papel', 'escola']
    }));
    discardPeriodicTasks();
  }));

  it('mantem a edicao e nao grava quando a leitura antes de salvar falha', fakeAsync(() => {
    const componente = abrir();
    componente.ativarEdicao();
    componente.enriquecimento()!.cor = 'Azul';
    componente.marcarSujo();
    produtos.obterEnriquecimento.and.returnValue(throwError(() => new Error('falha')));

    componente.finalizarEdicao();
    tick();

    expect(produtos.atualizarEnriquecimento).not.toHaveBeenCalled();
    expect(componente.modoEdicao()).toBeTrue();
    expect(componente.salvandoEnriquecimento()).toBeFalse();
    expect(toast.erroServidor).toHaveBeenCalled();
    discardPeriodicTasks();
  }));

  it('fica em silencio em falha ou demora e tenta de novo, sem acumular requisicoes', fakeAsync(() => {
    const componente = abrir();
    produtos.obterEnriquecimento.and.returnValue(throwError(() => new Error('falha')));
    passarIntervalo();

    produtos.obterEnriquecimento.and.returnValue(new Subject<never>());
    produtos.obterEnriquecimento.calls.reset();
    passarIntervalo();
    passarIntervalo();
    expect(produtos.obterEnriquecimento).toHaveBeenCalledTimes(1);

    produtos.obterEnriquecimento.and.callFake(() => resposta(enriquecidoPelaIa()));
    tick(TEMPO_LIMITE_CONFERENCIA_ENRIQUECIMENTO_MS);
    passarIntervalo();

    expect(componente.enriquecimento()!.seoTitle).toBe('Título da IA');
    expect(toast.erroServidor).not.toHaveBeenCalled();
    expect(toast.erro).not.toHaveBeenCalled();
    discardPeriodicTasks();
  }));

  it('para ao sair da aba Web, pausa com a aba do navegador oculta e para ao destruir a tela', fakeAsync(() => {
    const componente = abrir();
    visibilidade = 'hidden';
    passarIntervalo();
    expect(produtos.obterEnriquecimento).not.toHaveBeenCalled();

    visibilidade = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
    expect(produtos.obterEnriquecimento).toHaveBeenCalledTimes(1);

    componente.trocarAba('geral');
    passarIntervalo();
    expect(produtos.obterEnriquecimento).toHaveBeenCalledTimes(1);

    componente.trocarAba('web');
    passarIntervalo();
    expect(produtos.obterEnriquecimento).toHaveBeenCalledTimes(2);

    TestBed.resetTestingModule();
    passarIntervalo();
    expect(produtos.obterEnriquecimento).toHaveBeenCalledTimes(2);
  }));

  it('descarta a resposta atrasada ao sair da aba ou trocar de produto', fakeAsync(() => {
    const componente = abrir();
    const atrasada = new Subject<never>();
    produtos.obterEnriquecimento.and.returnValue(atrasada);
    passarIntervalo();
    componente.trocarAba('geral');
    atrasada.next({ sucesso: true, dados: enriquecidoPelaIa() } as never);
    expect(componente.enriquecimento()!.seoTitle).toBe('Título');

    componente.trocarAba('web');
    passarIntervalo();
    produtos.obterEnriquecimento.and.callFake(() => resposta(enriquecimento({ seoTitle: 'Outro produto' })));
    parametros.next(convertToParamMap({ id: '11' }));
    atrasada.next({ sucesso: true, dados: enriquecidoPelaIa() } as never);

    expect(componente.enriquecimento()!.seoTitle).toBe('Outro produto');
    expect(toast.sucesso).not.toHaveBeenCalled();
    passarIntervalo();
    expect(produtos.obterEnriquecimento.calls.mostRecent().args[0]).toBe(11);
    discardPeriodicTasks();
  }));

  it('nao consulta sem permissao de ver a aba Web', fakeAsync(() => {
    abrir(['produtos_geral:ler'], 'web');
    passarIntervalo();
    document.dispatchEvent(new Event('visibilitychange'));
    expect(produtos.obterEnriquecimento).not.toHaveBeenCalled();
    discardPeriodicTasks();
  }));

  it('mostra o resultado nos campos da tela sem marcar a edicao como alterada', fakeAsync(() => {
    configurar(produtos, PERMISSOES_VENDEDOR, toast, jasmine.createSpyObj<ConfirmService>('ConfirmService', ['confirmar']), 'web', parametros);
    const fixture = TestBed.createComponent(ProdutosDetalheComponent);
    const desenhar = () => { fixture.detectChanges(); tick(); fixture.detectChanges(); };
    desenhar();
    fixture.componentInstance.ativarEdicao();
    desenhar();

    servidor = enriquecidoPelaIa();
    passarIntervalo();
    desenhar();

    const valores = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>('input, textarea'))
      .map(campo => campo.value);
    expect(valores).toContain('Título da IA');
    expect(valores).toContain('Descrição da IA');
    expect(valores).toContain('papel, escola');
    expect(fixture.componentInstance.sujo()).toBeFalse();
    fixture.destroy();
    discardPeriodicTasks();
  }));
});
