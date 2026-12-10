import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { provideRouter } from '@angular/router';
import { SEM_CARREGAMENTO_DE_PAGINA } from '../../../../../core/carregamento/carregamento-pagina.interceptor';
import { ToastService } from '../../../../../core/feedback/toast.service';
import {
  AtendimentosDashboardComponent,
  INTERVALO_ATUALIZACAO_MS,
  TEMPO_LIMITE_ATUALIZACAO_MS
} from './atendimentos-dashboard.component';
import { AtendimentoWhatsappMensagem, SituacaoContagemAtendimento } from '../../models/atendimento-whatsapp.model';

registerLocaleData(localePt);

describe('AtendimentosDashboardComponent: atualização automática', () => {
  let fixture: ComponentFixture<AtendimentosDashboardComponent>;
  let component: AtendimentosDashboardComponent;
  let http: HttpTestingController;
  let visibilidade: DocumentVisibilityState;

  const atendimento = (id: number) => ({
    id,
    protocolo: `P${id}`,
    whatsappId: '5522999998888',
    status: 'Ativo',
    totalMensagens: 1,
    intervencoesHumanas: 0,
    cotacoesLista: 0,
    inicio: '2026-12-07T12:00:00Z',
    ultimaMensagem: '2026-12-07T12:00:00Z'
  });

  const pagina = (ids: number[], paginaAtual = 1) => ({
    sucesso: true,
    dados: { dados: ids.map(atendimento), totalRegistros: ids.length, paginaAtual, totalPaginas: 3 }
  });

  const ehListagem = (r: TestRequest) =>
    r.request.url.endsWith('/atendimento/whatsapp') && r.request.params.get('tamanho') !== '1';

  const pendentes = () => http.match(() => true);

  const responder = (requisicoes: TestRequest[], ids: number[], paginaAtual = 1) => {
    requisicoes.filter(r => !r.cancelled).forEach(r => {
      if (r.request.url.includes('/por-')) r.flush({ sucesso: true, dados: [] });
      else r.flush(pagina(ids, paginaAtual));
    });
  };

  const linhas = () => Array.from(fixture.nativeElement.querySelectorAll('tbody tr')) as HTMLElement[];

  const abrir = () => {
    fixture = TestBed.createComponent(AtendimentosDashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    responder(pendentes(), [1, 2]);
    fixture.detectChanges();
  };

  const passarIntervalo = () => {
    tick(INTERVALO_ATUALIZACAO_MS);
    return pendentes();
  };

  beforeEach(async () => {
    visibilidade = 'visible';
    spyOnProperty(document, 'visibilityState', 'get').and.callFake(() => visibilidade);
    await TestBed.configureTestingModule({
      imports: [AtendimentosDashboardComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  it('marca o atendimento só com arquivo, oferece o filtro e leva à ajuda da tela', fakeAsync(() => {
    abrir();
    component.itens.set([{ ...component.itens()[0], situacaoContagem: SituacaoContagemAtendimento.SomenteArquivo }]);
    fixture.detectChanges();

    const opcoes = Array.from(fixture.nativeElement.querySelectorAll('#atendimento-contagem option')) as HTMLOptionElement[];
    expect(opcoes.map(o => o.textContent?.trim())).toContain('Só arquivo (impressão)');
    expect(linhas()[0].textContent).toContain('Só arquivo');
    expect(component.filtro.contagem).toBe(SituacaoContagemAtendimento.Atendimento);
    const ajuda = fixture.nativeElement.querySelector('app-botao-ajuda a') as HTMLAnchorElement;
    expect(ajuda.getAttribute('href')).toBe('/central-ajuda/atendimentos-whatsapp');
    fixture.destroy();
  }));

  it('atualiza lista, contador e gráficos a cada 30 segundos, em silêncio e sem recriar linhas', fakeAsync(() => {
    abrir();
    const linhaDoPrimeiro = linhas()[0];

    const requisicoes = passarIntervalo();

    expect(requisicoes.length).toBe(4);
    expect(requisicoes.every(r => r.request.context.get(SEM_CARREGAMENTO_DE_PAGINA))).toBeTrue();
    const listagem = requisicoes.find(ehListagem)!.request.params;
    expect(listagem.get('ordenarPor')).toBe('ultimaMensagem');
    expect(listagem.get('direcao')).toBe('desc');
    expect(component.carregando()).toBeFalse();

    responder(requisicoes, [3, 1, 2]);
    fixture.detectChanges();

    expect(component.itens().map(i => i.id)).toEqual([3, 1, 2]);
    expect(component.listasAguardando()).toBe(3);
    expect(linhas()[1]).toBe(linhaDoPrimeiro);
    fixture.destroy();
  }));

  it('mantém página, tamanho, ordenação e o filtro aplicado, ignorando o que não foi filtrado', fakeAsync(() => {
    abrir();
    component.aoMudarTamanhoPagina(50);
    component.aoOrdenar({ campo: 'protocolo', direcao: 'asc' });
    component.aoMudarPagina(2);
    responder(pendentes(), [1], 2);
    component.filtro.status = 'Encerrado';

    const requisicoes = passarIntervalo();
    const parametros = requisicoes.find(ehListagem)!.request.params;

    expect(parametros.get('pagina')).toBe('2');
    expect(parametros.get('tamanho')).toBe('50');
    expect(parametros.get('ordenarPor')).toBe('protocolo');
    expect(parametros.get('direcao')).toBe('asc');
    expect(parametros.has('status')).toBeFalse();
    responder(requisicoes, [1], 2);
    fixture.destroy();
  }));

  it('não acumula requisições e descarta a atualização superada por ação do usuário', fakeAsync(() => {
    abrir();
    const automaticas = passarIntervalo();
    document.dispatchEvent(new Event('visibilitychange'));
    expect(pendentes().length).toBe(0);

    component.aoMudarPagina(2);

    expect(automaticas.every(r => r.cancelled)).toBeTrue();
    responder(pendentes(), [9], 2);
    expect(component.itens().map(i => i.id)).toEqual([9]);
    fixture.destroy();
  }));

  it('pausa com a aba oculta, atualiza ao voltar e para ao sair da tela', fakeAsync(() => {
    abrir();
    visibilidade = 'hidden';
    document.dispatchEvent(new Event('visibilitychange'));
    expect(passarIntervalo().length).toBe(0);

    visibilidade = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
    const aoVoltar = pendentes();
    expect(aoVoltar.length).toBe(4);

    fixture.destroy();

    expect(aoVoltar.every(r => r.cancelled)).toBeTrue();
    expect(passarIntervalo().length).toBe(0);
  }));

  it('não mostra erro quando a atualização automática falha e tenta de novo', fakeAsync(() => {
    abrir();
    const toast = TestBed.inject(ToastService);
    const erroServidor = spyOn(toast, 'erroServidor');

    passarIntervalo().forEach(r => r.flush(null, { status: 500, statusText: 'Erro' }));

    expect(erroServidor).not.toHaveBeenCalled();
    expect(component.itens().map(i => i.id)).toEqual([1, 2]);
    const novaTentativa = passarIntervalo();
    expect(novaTentativa.length).toBe(4);
    responder(novaTentativa, [4]);
    fixture.destroy();
  }));

  const periodo = (data: Date) => {
    const doisDigitos = (valor: number) => String(valor).padStart(2, '0');
    const prefixo = `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}`;
    const ultimoDia = new Date(data.getFullYear(), data.getMonth() + 1, 0).getDate();
    return { de: `${prefixo}-01`, ate: `${prefixo}-${doisDigitos(ultimoDia)}` };
  };

  const virarOMes = () => {
    const proximoMes = new Date(component.anoAtual, component.mesAtual, 1);
    spyOn<any>(component, 'agora').and.returnValue(proximoMes);
    return proximoMes;
  };

  const irParaPagina = (numero: number) => {
    component.aoMudarPagina(numero);
    responder(pendentes(), [numero * 10], numero);
  };

  it('volta para a página 1 quando a página pedida vem vazia', fakeAsync(() => {
    abrir();
    irParaPagina(3);

    const automaticas = passarIntervalo();
    responder(automaticas, [], 3);
    const retorno = pendentes();
    expect(retorno.length).toBe(1);
    expect(retorno[0].request.params.get('pagina')).toBe('1');
    expect(retorno[0].request.context.get(SEM_CARREGAMENTO_DE_PAGINA)).toBeTrue();
    responder(retorno, [7]);

    expect(component.paginaAtual()).toBe(1);
    expect(component.itens().map(i => i.id)).toEqual([7]);

    component.aoMudarPagina(2);
    responder(pendentes(), [], 2);
    const retornoDoUsuario = pendentes();
    expect(retornoDoUsuario[0].request.params.get('pagina')).toBe('1');
    responder(retornoDoUsuario, [8]);
    expect(component.itens().map(i => i.id)).toEqual([8]);
    expect(component.carregando()).toBeFalse();
    fixture.destroy();
  }));

  it('abandona requisição pendurada e segue para o próximo ciclo', fakeAsync(() => {
    abrir();
    const penduradas = passarIntervalo();

    tick(TEMPO_LIMITE_ATUALIZACAO_MS);

    expect(penduradas.every(r => r.cancelled)).toBeTrue();
    const seguintes = (tick(INTERVALO_ATUALIZACAO_MS - TEMPO_LIMITE_ATUALIZACAO_MS), pendentes());
    expect(seguintes.length).toBe(4);
    responder(seguintes, [5]);
    expect(component.itens().map(i => i.id)).toEqual([5]);
    fixture.destroy();
  }));

  it('avança o período padrão na virada do mês', fakeAsync(() => {
    abrir();
    const proximoMes = virarOMes();

    const requisicoes = passarIntervalo();
    const parametros = requisicoes.find(ehListagem)!.request.params;
    const diario = requisicoes.find(r => r.request.url.endsWith('/por-dia'))!.request.params;

    expect(parametros.get('de')).toBe(periodo(proximoMes).de);
    expect(parametros.get('ate')).toBe(periodo(proximoMes).ate);
    expect(component.filtro.de).toBe(periodo(proximoMes).de);
    expect(diario.get('mes')).toBe(String(proximoMes.getMonth() + 1));
    expect(component.anoMensal).toBe(proximoMes.getFullYear());
    responder(requisicoes, [1]);
    fixture.destroy();
  }));

  it('não muda período nem mês escolhidos pelo usuário na virada do mês', fakeAsync(() => {
    abrir();
    component.filtro.de = '2020-01-05';
    component.filtro.ate = '2020-01-20';
    component.aplicarFiltros();
    component.anoDiario = 2020;
    component.mesDiario = 3;
    component.carregarDiario();
    component.anoMensal = 2020;
    component.carregarMensal();
    responder(pendentes(), [1]);
    virarOMes();

    const requisicoes = passarIntervalo();
    const parametros = requisicoes.find(ehListagem)!.request.params;

    expect(parametros.get('de')).toBe('2020-01-05');
    expect(parametros.get('ate')).toBe('2020-01-20');
    expect(component.mesDiario).toBe(3);
    expect(component.anoDiario).toBe(2020);
    expect(component.anoMensal).toBe(2020);
    responder(requisicoes, [1]);
    fixture.destroy();
  }));

  it('usa o mês corrente ao limpar depois da virada', fakeAsync(() => {
    abrir();
    const proximoMes = virarOMes();

    component.limparFiltros();
    const requisicoes = pendentes().filter(r => !r.cancelled);

    expect(requisicoes.find(ehListagem)!.request.params.get('de')).toBe(periodo(proximoMes).de);
    expect(component.mesDiario).toBe(proximoMes.getMonth() + 1);
    responder(requisicoes, [1]);
    fixture.destroy();
  }));

  it('só considera o resultado do último pedido do usuário', fakeAsync(() => {
    abrir();
    component.aoMudarPagina(2);
    component.carregarMensal();
    component.carregarDiario();
    const anteriores = pendentes();

    component.aoMudarPagina(3);
    component.carregarMensal();
    component.carregarDiario();

    expect(anteriores.every(r => r.cancelled)).toBeTrue();
    responder(pendentes(), [30], 3);
    expect(component.paginaAtual()).toBe(3);
    fixture.destroy();
  }));

  const falharListagem = () => {
    const requisicoes = pendentes();
    requisicoes.find(ehListagem)!.flush(null, { status: 500, statusText: 'Erro' });
    responder(requisicoes.filter(r => !ehListagem(r)), []);
  };

  it('mantém a consulta exibida quando o pedido do usuário falha', fakeAsync(() => {
    abrir();
    spyOn(TestBed.inject(ToastService), 'erroServidor');
    irParaPagina(2);
    component.filtro.status = 'Encerrado';
    component.aoMudarTamanhoPagina(50);
    falharListagem();
    component.aoOrdenar({ campo: 'protocolo', direcao: 'asc' });
    falharListagem();

    const requisicoes = passarIntervalo();
    const parametros = requisicoes.find(ehListagem)!.request.params;

    expect(parametros.get('pagina')).toBe('2');
    expect(parametros.get('tamanho')).toBe('10');
    expect(parametros.get('ordenarPor')).toBe('ultimaMensagem');
    expect(parametros.has('status')).toBeFalse();
    expect(component.tamanhoPagina()).toBe(10);
    expect(component.ordenacaoAtual()).toEqual({ campo: 'ultimaMensagem', direcao: 'desc' });
    responder(requisicoes, [20], 2);
    fixture.destroy();
  }));
});

describe('AtendimentosDashboardComponent: histórico rola até o fim', () => {
  let fixture: ComponentFixture<AtendimentosDashboardComponent>;
  let component: AtendimentosDashboardComponent;
  let http: HttpTestingController;

  const mensagens = (quantidade: number): AtendimentoWhatsappMensagem[] =>
    Array.from({ length: quantidade }, (_, i) => ({ quem: 'Cliente', mensagem: `Mensagem ${i}`, dataHora: '2026-12-10T12:00:00Z' }) as unknown as AtendimentoWhatsappMensagem);

  const esperarLayout = () => new Promise<void>(resolve => setTimeout(resolve, 100));

  const rolagem = () => fixture.nativeElement.ownerDocument.querySelector('.overflow-y-auto .space-y-3.p-4')?.closest('.overflow-y-auto') as HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AtendimentosDashboardComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AtendimentosDashboardComponent);
    component = fixture.componentInstance;
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    http.match(() => true).forEach(r => { if (!r.cancelled) r.flush({ sucesso: true, dados: [] }); });
  });

  afterEach(() => fixture.nativeElement.remove());

  const abrirHistorico = async (id: number, quantidade: number) => {
    component.abrirHistorico({ id, protocolo: `P${id}`, whatsappId: '5522999998888' } as never);
    fixture.detectChanges();
    http.expectOne(r => r.url.includes(`/${id}/`) || r.url.endsWith(`/${id}`)).flush({ sucesso: true, dados: mensagens(quantidade) });
    fixture.detectChanges();
    await esperarLayout();
  };

  const noFim = (el: HTMLElement) => el.scrollHeight - el.scrollTop - el.clientHeight <= 2;

  it('abre a conversa na última mensagem e repete ao trocar de atendimento', async () => {
    await abrirHistorico(1, 200);
    expect(rolagem().scrollHeight).toBeGreaterThan(rolagem().clientHeight);
    expect(noFim(rolagem())).toBeTrue();

    component.fecharHistorico();
    fixture.detectChanges();
    await abrirHistorico(2, 150);
    expect(noFim(rolagem())).toBeTrue();
  });

  it('não tira o usuário do histórico quando o conteúdo cresce depois de ele rolar para cima', async () => {
    await abrirHistorico(1, 200);
    rolagem().scrollTop = 0;
    await esperarLayout();
    component.mensagens.update(m => [...m, ...mensagens(5)]);
    fixture.detectChanges();
    await esperarLayout();
    expect(rolagem().scrollTop).toBe(0);
  });

  it('acompanha o fim quando o conteúdo cresce e o usuário já estava no fim', async () => {
    await abrirHistorico(1, 200);
    component.mensagens.update(m => [...m, ...mensagens(5)]);
    fixture.detectChanges();
    await esperarLayout();
    expect(noFim(rolagem())).toBeTrue();
  });
});
