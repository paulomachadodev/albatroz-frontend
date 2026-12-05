import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { DomSanitizer } from '@angular/platform-browser';
import { Subject, of, throwError } from 'rxjs';
import { ProdutosDetalheComponent } from './produtos-detalhe.component';
import { ProdutosService } from '../../services/produtos.service';
import { MarcasService } from '../../services/marcas.service';
import { ContatosService } from '../../../cadastros/contatos/services/contatos.service';
import { ToastService } from '../../../../core/feedback/toast.service';
import { ConfirmService } from '../../../../core/feedback/confirm.service';
import { ThemeService } from '../../../../core/theme/theme.service';
import { AuthService } from '../../../../core/auth/auth.service';
import { MarketplaceProduto, ProdutoDetalhe } from '../../models/produto.model';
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

function configurar(produtos: ProdutosService, permissoes: string[], toast: ToastService, confirmar: ConfirmService, aba: string | null) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: '10' })), snapshot: { queryParamMap: convertToParamMap(aba ? { aba } : {}) } } },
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
