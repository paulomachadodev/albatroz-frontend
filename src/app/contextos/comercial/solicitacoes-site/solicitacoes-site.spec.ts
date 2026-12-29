import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Subject, of, throwError } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiService } from '../../../core/http/api.service';
import { ToastService } from '../../../core/feedback/toast.service';
import { SituacaoSolicitacaoSite, SolicitacaoSiteDetalhe, SolicitacaoSiteResumo } from './models/solicitacao-site.model';
import { SOLICITACOES_SITE_ROUTES } from './solicitacoes-site.routes';
import { SolicitacoesSiteService } from './services/solicitacoes-site.service';

const resumo = (extra: Partial<SolicitacaoSiteResumo> = {}): SolicitacaoSiteResumo => ({
  id: 7, codigo: 'PS-0007', situacao: SituacaoSolicitacaoSite.Novo, nomeCliente: 'Ana Souza', telefoneCliente: '22999998888', nomeLista: '5º ano',
  nomeVendedor: null, quantidadeItens: 3, total: 120, totalPix: 114, entregaPorContaCliente: false, criadoEm: '2026-12-20T13:00:00Z', validoAte: '2026-12-30T13:00:00Z', ...extra
});

const detalhe = (extra: Partial<SolicitacaoSiteDetalhe> = {}): SolicitacaoSiteDetalhe => ({
  id: 7, codigo: 'PS-0007', situacao: SituacaoSolicitacaoSite.Novo, nomeCliente: 'Ana Souza', telefoneCliente: '22999998888', codigoClienteAsavix: 321, codigoClienteTiny: 'CLI-55', querCpfNaNota: true, idVendedor: 4, nomeVendedor: 'Bruno Lima',
  entregaPorContaCliente: false, enderecoEntrega: null, nomeLista: '5º ano', itensListaTotal: 5, itensListaRetirados: 2, perdeuDescontoParceira: true,
  total: 120, totalPix: 114, totalDinheiro: 118, percentualPix: 5, percentualDinheiro: 2, observacaoCliente: null, observacaoEquipe: null,
  validoAte: '2026-12-30T13:00:00Z', criadoEm: '2026-12-20T13:00:00Z',
  itens: [
    { origem: 1, categoria: 'Cadernos', codigo: 'C1', descricao: 'Caderno novo', descricaoOriginal: 'Caderno velho', unidade: 'UN', quantidade: 2, precoUnitario: 10, totalItem: 20, urlImagem: null, semDesconto: false, trocado: true, pedeSugestao: false },
    { origem: 2, categoria: null, codigo: null, descricao: 'Algo parecido', descricaoOriginal: null, unidade: null, quantidade: 1, precoUnitario: 5, totalItem: 5, urlImagem: null, semDesconto: true, trocado: false, pedeSugestao: true }
  ],
  historico: [{ situacaoAnterior: null, situacaoNova: SituacaoSolicitacaoSite.Novo, observacao: null, criadoEm: '2026-12-20T13:00:00Z' }],
  ...extra
});

const vendedores = [{ id: 4, nome: 'Bruno Lima' }, { id: 5, nome: 'Carla Dias' }];

describe('Solicitações Site', () => {
  const permissoes = signal<string[]>([]);
  let api: { get: jasmine.Spy; getPaginado: jasmine.Spy; put: jasmine.Spy; post: jasmine.Spy; getBlob: jasmine.Spy };

  beforeEach(() => {
    permissoes.set(['solicitacoes_site:ler', 'solicitacoes_site:editar', 'solicitacoes_site:excluir']);
    api = {
      get: jasmine.createSpy('get').and.callFake((caminho: string) => of(
        caminho.endsWith('/novos') ? { total: 2 }
        : caminho.endsWith('/vendedores') ? vendedores
        : caminho.endsWith('/whatsapp/modelo') ? { podeEnviar: true, motivo: null, telefone: '22999998888', mensagem: 'Seu pedido está separado.' }
        : detalhe())),
      post: jasmine.createSpy('post').and.returnValue(of(null)),
      getPaginado: jasmine.createSpy('getPaginado').and.returnValue(of({ dados: [resumo()], paginaAtual: 1, totalPaginas: 1, totalRegistros: 1, registrosPorPagina: 20 })),
      put: jasmine.createSpy('put').and.returnValue(of(null)),
      getBlob: jasmine.createSpy('getBlob').and.returnValue(of(new Blob(['pdf'])))
    };
    TestBed.configureTestingModule({ providers: [
      provideRouter([{ path: 'comercial/solicitacoes-site', children: SOLICITACOES_SITE_ROUTES }, { path: 'dashboard', children: [] }]),
      { provide: AuthService, useValue: { usuario: signal({ id: 1 }), empresaIdAtual: () => 9, temPermissao: (p: string) => permissoes().includes(p) } },
      { provide: ApiService, useValue: api }
    ] });
    TestBed.inject(SolicitacoesSiteService).estadoLista = null;
  });

  it('lista todas as solicitações com ações de linha e atualiza o contador de novos', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/comercial/solicitacoes-site');
    harness.detectChanges();
    const elemento: HTMLElement = harness.routeNativeElement!;
    expect(elemento.textContent).toContain('PS-0007');
    expect(elemento.textContent).toContain('Ana Souza');
    expect(elemento.textContent).toContain('(22) 99999-8888');
    expect(elemento.querySelectorAll('app-btn-icone').length).toBe(2);
    const [, , filtro] = api.getPaginado.calls.mostRecent().args;
    expect(filtro.situacoes).toBeUndefined();
    expect(TestBed.inject(SolicitacoesSiteService).novos()).toBe(2);
  });

  it('mantém Itens na posição e põe Total antes das ações', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/comercial/solicitacoes-site');
    harness.detectChanges();
    const elemento: HTMLElement = harness.routeNativeElement!;
    const textos = (seletor: string) => Array.from(elemento.querySelectorAll(seletor)).map(celula => celula.textContent!.replace(/\s+/g, ' ').trim());
    expect(textos('thead th')).toEqual(['Pedido', 'Cliente', 'Itens', 'Vendedor', 'Situação', 'Total', 'Ações']);
    const celulas = textos('tbody tr:first-child td');
    expect(celulas[2]).toBe('3 itens5º ano');
    expect(celulas[5]).toContain('120,00');
    expect(celulas[5]).toContain('Pix');
    expect(celulas[5]).toContain('114,00');
  });

  it('volta para todas as situações ao limpar o filtro', async () => {
    const harness = await RouterTestingHarness.create();
    const componente = await harness.navigateByUrl('/comercial/solicitacoes-site') as { limparFiltros(): void; aplicarFiltros(): void; filtro: { situacoes?: number[] } };
    componente.filtro.situacoes = [SituacaoSolicitacaoSite.Atendido];
    componente.aplicarFiltros();
    expect(api.getPaginado.calls.mostRecent().args[2].situacoes).toEqual([SituacaoSolicitacaoSite.Atendido]);
    componente.limparFiltros();
    expect(componente.filtro.situacoes).toEqual([]);
    expect(api.getPaginado.calls.mostRecent().args[2].situacoes).toBeUndefined();
  });

  it('mostra avisos de troca e sugestão, nunca o CPF, e avança a situação', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/comercial/solicitacoes-site/7');
    harness.detectChanges();
    const elemento: HTMLElement = harness.routeNativeElement!;
    expect(elemento.textContent).toContain('1 item foi trocado');
    expect(elemento.textContent).toContain('1 item pede sugestão');
    expect(elemento.textContent).toContain('perdeu o desconto de escola parceira');
    expect(elemento.textContent).toContain('Iniciar separação');
    const botao = Array.from(elemento.querySelectorAll('button')).find(b => b.textContent?.includes('Iniciar separação'))!;
    botao.click();
    expect(api.put).toHaveBeenCalledWith('/v1/comercial/solicitacoes-site/7/situacao', { situacao: SituacaoSolicitacaoSite.EmSeparacao, observacao: null });
  });

  const blocoCliente = async (permitidas: string[], extra: Partial<SolicitacaoSiteDetalhe> = {}): Promise<HTMLElement> => {
    permissoes.set(permitidas);
    api.get.and.callFake((caminho: string) => of(caminho.endsWith('/novos') ? { total: 0 } : caminho.endsWith('/vendedores') ? vendedores : detalhe(extra)));
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/comercial/solicitacoes-site/7');
    harness.detectChanges();
    return harness.routeNativeElement!;
  };
  const textoCorrido = (elemento: HTMLElement) => elemento.textContent!.replace(/\s+/g, ' ');

  it('mostra os códigos do cliente com link para o contato quando pode ler contatos', async () => {
    const elemento = await blocoCliente(['solicitacoes_site:ler', 'contatos:ler']);
    expect(textoCorrido(elemento)).toContain('Código no Tiny: CLI-55');
    expect(textoCorrido(elemento)).not.toContain('Asavix');
    expect(textoCorrido(elemento)).toContain('Código: 321');
    expect(elemento.querySelector('a[href="/cadastros/contatos/321"]')).not.toBeNull();
  });

  it('mostra o código do cliente sem link sem permissão de ler contatos', async () => {
    const elemento = await blocoCliente(['solicitacoes_site:ler']);
    expect(textoCorrido(elemento)).toContain('Código: 321');
    expect(elemento.querySelector('a[href="/cadastros/contatos/321"]')).toBeNull();
  });

  it('mostra traço quando o cliente não tem contato vinculado', async () => {
    const elemento = await blocoCliente(['solicitacoes_site:ler', 'contatos:ler'], { codigoClienteAsavix: null, codigoClienteTiny: null });
    expect(textoCorrido(elemento)).toContain('Código no Tiny: -');
    expect(textoCorrido(elemento)).toContain('Código: -');
    expect(elemento.querySelector('a[href^="/cadastros/contatos"]')).toBeNull();
  });

  it('imprime o PDF direto, sem baixar o arquivo', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/comercial/solicitacoes-site/7');
    harness.detectChanges();
    const elemento: HTMLElement = harness.routeNativeElement!;
    const botao = Array.from(elemento.querySelectorAll('button')).find(b => b.textContent?.trim() === 'Imprimir')!;
    botao.click();
    expect(api.getBlob).toHaveBeenCalled();
    const quadro = document.body.querySelector('iframe[aria-hidden="true"]');
    expect(quadro).not.toBeNull();
    quadro!.remove();
  });

  it('exige motivo para cancelar e esconde as ações sem permissão', async () => {
    permissoes.set(['solicitacoes_site:ler']);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/comercial/solicitacoes-site/7');
    harness.detectChanges();
    const elemento: HTMLElement = harness.routeNativeElement!;
    expect(elemento.textContent).not.toContain('Iniciar separação');
    expect(elemento.textContent).not.toContain('Cancelar solicitação');
  });

  it('cancela com o motivo informado', async () => {
    const harness = await RouterTestingHarness.create();
    const componente = await harness.navigateByUrl('/comercial/solicitacoes-site/7') as { abrirCancelamento(): void; confirmarCancelamento(): void; motivoCancelamento: string };
    componente.abrirCancelamento();
    componente.confirmarCancelamento();
    expect(api.put).not.toHaveBeenCalled();
    componente.motivoCancelamento = 'Cliente desistiu';
    componente.confirmarCancelamento();
    expect(api.put).toHaveBeenCalledWith('/v1/comercial/solicitacoes-site/7/situacao', { situacao: SituacaoSolicitacaoSite.Cancelado, observacao: 'Cliente desistiu' });
    expect(TestBed.inject(ToastService).toasts().length).toBeGreaterThan(0);
  });

  const linhasComAviso = async (): Promise<NodeListOf<Element>> => {
    api.getPaginado.and.returnValue(of({ dados: [resumo({ id: 1 }), resumo({ id: 2, situacao: SituacaoSolicitacaoSite.Separado })], paginaAtual: 1, totalPaginas: 1, totalRegistros: 2, registrosPorPagina: 20 }));
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/comercial/solicitacoes-site');
    harness.detectChanges();
    return harness.routeNativeElement!.querySelectorAll('app-btn-icone');
  };

  it('mostra o aviso no WhatsApp só na linha Separado', async () => {
    expect((await linhasComAviso()).length).toBe(5);
  });

  it('esconde o aviso no WhatsApp sem permissão de editar', async () => {
    permissoes.set(['solicitacoes_site:ler']);
    expect((await linhasComAviso()).length).toBe(4);
  });

  it('no detalhe o botão de aviso só aparece com Separado e envia o modelo editado', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/comercial/solicitacoes-site/7');
    harness.detectChanges();
    expect(harness.routeNativeElement!.textContent).not.toContain('Enviar aviso no WhatsApp');

    api.get.and.callFake((caminho: string) => of(
      caminho.endsWith('/novos') ? { total: 2 }
      : caminho.endsWith('/vendedores') ? vendedores
      : caminho.endsWith('/whatsapp/modelo') ? { podeEnviar: true, motivo: null, telefone: '22999998888', mensagem: 'Seu pedido está separado.' }
      : detalhe({ situacao: SituacaoSolicitacaoSite.Separado })));
    await harness.navigateByUrl('/comercial/solicitacoes-site');
    await harness.navigateByUrl('/comercial/solicitacoes-site/7');
    harness.detectChanges();
    const elemento: HTMLElement = harness.routeNativeElement!;
    const botao = Array.from(elemento.querySelectorAll('button')).find(b => b.textContent?.includes('Enviar aviso no WhatsApp'))!;
    botao.click();
    harness.detectChanges();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(api.get).toHaveBeenCalledWith('/v1/comercial/solicitacoes-site/7/whatsapp/modelo');
    const enviar = Array.from(document.body.querySelectorAll('app-modal button')).find(b => b.textContent?.trim() === 'Enviar') as HTMLButtonElement;
    enviar.click();
    expect(api.post).toHaveBeenCalledWith('/v1/comercial/solicitacoes-site/7/whatsapp', { telefone: '22999998888', mensagem: 'Seu pedido está separado.' });
  });

  type TelaVendedor = {
    definirVendedor(id: number): void; avancar(): void; vendedorSelecionado(): number;
    opcoesVendedor(): { id: number; nome: string }[]; faltaVendedor(): boolean;
  };

  const abrirDetalhe = async (extra: Partial<SolicitacaoSiteDetalhe> = {}, permitidas?: string[]) => {
    if (permitidas) permissoes.set(permitidas);
    api.get.and.callFake((caminho: string) => of(caminho.endsWith('/novos') ? { total: 0 } : caminho.endsWith('/vendedores') ? vendedores : detalhe(extra)));
    const harness = await RouterTestingHarness.create();
    const componente = await harness.navigateByUrl('/comercial/solicitacoes-site/7') as unknown as TelaVendedor;
    harness.detectChanges();
    await harness.fixture.whenStable();
    harness.detectChanges();
    const elemento: HTMLElement = harness.routeNativeElement!;
    const botao = (texto: string) => Array.from(elemento.querySelectorAll('button')).find(b => b.textContent?.trim() === texto)!;
    return { harness, componente, elemento, botao };
  };

  it('mostra o vendedor na listagem e Sem vendedor quando não há', async () => {
    api.getPaginado.and.returnValue(of({ dados: [resumo({ id: 1, nomeVendedor: 'Carla Dias' }), resumo({ id: 2 })], paginaAtual: 1, totalPaginas: 1, totalRegistros: 2, registrosPorPagina: 20 }));
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/comercial/solicitacoes-site');
    harness.detectChanges();
    const texto = harness.routeNativeElement!.textContent!;
    expect(texto).toContain('Carla Dias');
    expect(texto).toContain('Sem vendedor');
  });

  it('exige vendedor para iniciar a separação', async () => {
    const { componente, elemento, botao } = await abrirDetalhe({ idVendedor: null, nomeVendedor: null });
    expect(elemento.textContent).toContain('Escolha o vendedor antes de iniciar a separação.');
    expect(elemento.querySelector('p-select')!.textContent).toContain('Sem vendedor');
    expect(botao('Iniciar separação').disabled).toBeTrue();
    componente.avancar();
    expect(api.put).not.toHaveBeenCalled();
  });

  it('salva o vendedor escolhido e bloqueia PDF e impressão enquanto grava', async () => {
    const gravacao = new Subject<null>();
    api.put.and.returnValue(gravacao);
    const { harness, componente, elemento, botao } = await abrirDetalhe({ idVendedor: null, nomeVendedor: null });
    componente.definirVendedor(5);
    harness.detectChanges();
    expect(api.put).toHaveBeenCalledWith('/v1/comercial/solicitacoes-site/7/vendedor', { idVendedor: 5 });
    expect(botao('Baixar PDF').disabled).toBeTrue();
    expect(botao('Imprimir').disabled).toBeTrue();
    gravacao.next(null);
    gravacao.complete();
    harness.detectChanges();
    expect(botao('Baixar PDF').disabled).toBeFalse();
    expect(botao('Iniciar separação').disabled).toBeFalse();
    expect(elemento.textContent).not.toContain('Escolha o vendedor antes de iniciar a separação.');
    expect(TestBed.inject(ToastService).toasts().length).toBeGreaterThan(0);
  });

  it('volta ao vendedor anterior quando não consegue salvar', async () => {
    api.put.and.returnValue(throwError(() => ({ status: 500 })));
    const { componente } = await abrirDetalhe();
    componente.definirVendedor(5);
    expect(componente.vendedorSelecionado()).toBe(4);
  });

  it('não oferece Sem vendedor quando o pedido já está em atendimento', async () => {
    const { componente } = await abrirDetalhe({ situacao: SituacaoSolicitacaoSite.EmSeparacao });
    expect(componente.opcoesVendedor().map(v => v.id)).toEqual([4, 5]);
  });

  it('oferece Sem vendedor no pedido novo', async () => {
    const { componente } = await abrirDetalhe();
    expect(componente.opcoesVendedor().map(v => v.id)).toEqual([0, 4, 5]);
  });

  it('mostra o vendedor gravado que não está mais ativo e desabilita sem permissão de editar', async () => {
    const { elemento } = await abrirDetalhe({ idVendedor: 99, nomeVendedor: 'Vendedor Antigo' }, ['solicitacoes_site:ler']);
    const seletor = elemento.querySelector('p-select')!;
    expect(seletor.textContent).toContain('Vendedor Antigo');
    expect(seletor.querySelector('[aria-disabled="true"]')).not.toBeNull();
  });

  it('põe o CPF/CNPJ na nota abaixo da entrega, o vendedor ao lado e rola a lista dentro do painel', async () => {
    const muitos = Array.from({ length: 30 }, (_, i) => ({ id: i + 1, nome: `Vendedor ${i + 1}` }));
    api.get.and.callFake((caminho: string) => of(caminho.endsWith('/novos') ? { total: 0 } : caminho.endsWith('/vendedores') ? muitos : detalhe()));
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/comercial/solicitacoes-site/7');
    harness.detectChanges();
    const elemento: HTMLElement = harness.routeNativeElement!;
    const campo = elemento.querySelector('p-select')!;
    const colunas = Array.from(elemento.querySelectorAll('dl > div')).slice(0, 4).map(coluna => coluna.querySelector('dt')!.textContent!.trim());
    expect(colunas).toEqual(['Cliente', 'Lista', 'Entrega', 'Vendedor']);
    const entrega = elemento.querySelectorAll('dl > div')[2];
    expect(entrega.textContent).toContain('CPF/CNPJ na nota');
    expect(campo.closest('dl > div')!.textContent).not.toContain('CPF/CNPJ na nota');

    (campo.querySelector('[role="combobox"]') as HTMLElement).click();
    harness.detectChanges();
    await harness.fixture.whenStable();
    harness.detectChanges();
    const lista = document.body.querySelector('[role="listbox"]')!.parentElement as HTMLElement;
    expect(getComputedStyle(lista).overflowY).toBe('auto');
    await new Promise(r => setTimeout(r, 300));
    expect(lista.scrollHeight).toBeGreaterThan(lista.clientHeight);
    expect(lista.clientHeight).toBeLessThanOrEqual(200);
    (campo.querySelector('[role="combobox"]') as HTMLElement).click();
    harness.detectChanges();
  });

  const abrirAba = (elemento: HTMLElement, id: string) => (elemento.querySelector(`[data-aba="${id}"]`) as HTMLButtonElement).click();

  it('abre em Itens e separa Observação e Histórico em abas, com os avisos fora delas', async () => {
    const { harness, elemento } = await abrirDetalhe({ observacaoCliente: 'Encapar os cadernos' });
    expect(Array.from(elemento.querySelectorAll('[data-aba]')).map(aba => aba.getAttribute('data-aba'))).toEqual(['itens', 'observacao', 'historico']);
    expect(elemento.querySelector('table')).not.toBeNull();
    expect(elemento.textContent).not.toContain('Encapar os cadernos');
    expect(elemento.querySelector('[data-aba="observacao"]')!.textContent).toContain('observação do cliente');

    abrirAba(elemento, 'observacao');
    harness.detectChanges();
    expect(elemento.textContent).toContain('Encapar os cadernos');
    expect(elemento.querySelector('table')).toBeNull();
    expect(elemento.textContent).toContain('1 item foi trocado');

    abrirAba(elemento, 'historico');
    harness.detectChanges();
    expect(elemento.textContent).toContain('20/12/2026 10:00');
    expect(elemento.querySelector('textarea')).toBeNull();
  });

  it('não sinaliza a aba Observação sem observação do cliente', async () => {
    const { elemento } = await abrirDetalhe();
    expect(elemento.querySelector('[data-aba="observacao"]')!.textContent!.trim()).toBe('Observação');
  });

  it('habilita e salva a observação da equipe, mantendo o texto ao trocar de aba', async () => {
    const { harness, elemento, botao } = await abrirDetalhe();
    abrirAba(elemento, 'observacao');
    harness.detectChanges();
    await harness.fixture.whenStable();
    expect(botao('Salvar observação').disabled).toBeTrue();
    const texto = elemento.querySelector('textarea')!;
    texto.value = 'Separar na caixa azul';
    texto.dispatchEvent(new Event('input'));
    harness.detectChanges();
    abrirAba(elemento, 'itens');
    harness.detectChanges();
    abrirAba(elemento, 'observacao');
    harness.detectChanges();
    await harness.fixture.whenStable();
    expect(elemento.querySelector('textarea')!.value).toBe('Separar na caixa azul');
    expect(botao('Salvar observação').disabled).toBeFalse();
    botao('Salvar observação').click();
    expect(api.put).toHaveBeenCalledWith('/v1/comercial/solicitacoes-site/7/observacao', { observacao: 'Separar na caixa azul' });
  });
});
