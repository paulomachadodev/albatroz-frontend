import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/auth/auth.service';
import { ConfirmService } from '../../core/feedback/confirm.service';
import { ToastService } from '../../core/feedback/toast.service';
import { EmpresaFlagsService } from '../../core/empresa/empresa-flags.service';
import { ApiService } from '../../core/http/api.service';
import { CONFIGURACOES_ROUTES } from '../administracao/configuracoes/configuracoes.routes';
import { RespostaSocialCanalCartaoComponent } from '../administracao/configuracoes/pages/configuracoes-pagina/resposta-social-canal-cartao.component';
import { RespostasSociaisConfiguracaoComponent } from '../administracao/configuracoes/pages/configuracoes-pagina/respostas-sociais-configuracao.component';
import { InteracaoSocial, RespostaSocialConfig } from './models/respostas-sociais.model';
import { FilaRespostasComponent } from './pages/fila-respostas/fila-respostas.component';
import { RESPOSTAS_SOCIAIS_ROUTES } from './respostas-sociais.routes';

const configuracao = (extra: Partial<RespostaSocialConfig> = {}): RespostaSocialConfig => ({
  canal: 1, ativo: false, publicarSemAprovacao: false, responderElogios: false, ocultarSpam: false, usarPrimeiroNome: true, usarEmojis: false,
  destinoCompra: 3, bioComLink: false, telefoneCitado: null, siteCitado: null, telefoneEmpresa: '(22) 99999-8888', siteEmpresa: 'www.exemplo.com.br', horarioEmpresa: 'Seg a sex 9h às 18h; dom fechado', linkMapaEmpresa: 'https://maps.app.goo.gl/abc123', esperaRespostaSeg: 30, pausaHumanoMin: 15, tamanhoMaximo: 300,
  tom: null, assinatura: null, palavrasBloqueadas: null, instrucoes: null, desligadaEm: null, versao: 'v1', existe: true, ...extra
});

const interacao = (extra: Partial<InteracaoSocial> = {}): InteracaoSocial => ({
  id: 5, canal: 1, idExterno: 'x', nomeAutor: 'Ana', texto: 'Quanto custa?', recebidoEm: '2026-12-11T12:00:00Z', situacao: 2, intencao: 'compra',
  respostaTexto: 'Chame no WhatsApp', respostaGeradaEm: null, respostaEnviadaEm: null, respostaAutomatica: false, motivoHumano: null,
  erroSanitizado: null, tentativas: 0, atualizadoEm: '2026-12-11T12:00:00Z', conversaId: null, eco: false, idExternoAutor: null, ...extra
});

describe('Respostas nas redes sociais', () => {
  const permissoes = signal<string[]>([]);
  let api: { get: jasmine.Spy; getPaginado: jasmine.Spy; post: jasmine.Spy; put: jasmine.Spy };

  beforeEach(() => {
    permissoes.set(['respostas_sociais:ler', 'respostas_sociais:aprovar', 'respostas_sociais:configurar']);
    api = {
      get: jasmine.createSpy('get').and.callFake((caminho: string) => of(
        caminho.includes('conexao') ? { sucesso: true, dados: { conectada: true, nomeConta: 'Loja', usuarioInstagram: 'loja', podeResponderComentarios: false, podeResponderMensagens: false, podeAssinarWebhook: true, escoposFaltando: ['instagram_manage_comments'], escoposFaltandoMensagens: ['instagram_manage_messages'], situacaoConexao: 1, expiraEm: null, urlWebhook: 'https://api/webhook', tokenVerificacao: 'tok', paginaSelecionada: true, nomePagina: 'Pagina Loja', podeResponderComentariosFacebook: false, escoposFaltandoComentariosFacebook: ['pages_manage_engagement'], podeResponderMessenger: false, escoposFaltandoMessenger: ['pages_messaging'] } }
          : caminho.includes('pendentes') ? { sucesso: true, dados: { total: 2, rascunhos: 1, precisaDePessoa: 1 } }
          : { sucesso: true, dados: configuracao() })),
      getPaginado: jasmine.createSpy('getPaginado').and.returnValue(of({ sucesso: true, dados: { dados: [interacao()], paginaAtual: 1, totalPaginas: 1, totalRegistros: 1, registrosPorPagina: 10 } })),
      post: jasmine.createSpy('post').and.returnValue(of({ sucesso: true, dados: interacao({ situacao: 4 }) })),
      put: jasmine.createSpy('put').and.returnValue(of({ sucesso: true, dados: configuracao({ ativo: true, versao: 'v2' }) }))
    };
    TestBed.configureTestingModule({ providers: [
      provideRouter([
        { path: 'configuracoes', children: CONFIGURACOES_ROUTES },
        { path: 'atendimento/respostas-sociais', children: RESPOSTAS_SOCIAIS_ROUTES },
        { path: 'dashboard', children: [] }
      ]),
      { provide: AuthService, useValue: { usuario: signal({ id: 1 }), empresaIdAtual: () => 9, temPermissao: (p: string) => permissoes().includes(p) } },
      { provide: EmpresaFlagsService, useValue: { carregar: () => undefined, tinyAtivo: () => false } },
      { provide: ConfirmService, useValue: { confirmar: () => Promise.resolve(true) } },
      { provide: ApiService, useValue: api }
    ] });
  });

  it('lista a fila, mostra aviso de pendentes e aprova com o texto editado', async () => {
    const harness = await RouterTestingHarness.create();
    const pagina = await harness.navigateByUrl('/atendimento/respostas-sociais', FilaRespostasComponent);
    harness.detectChanges();
    const texto = harness.routeNativeElement?.textContent ?? '';
    expect(texto).toContain('Ana');
    expect(texto).toContain('2 respostas esperam uma pessoa.');
    pagina.editar(pagina.itens()[0], 'Texto novo');
    await pagina.aprovar(pagina.itens()[0]);
    expect(api.post).toHaveBeenCalledWith('/v1/respostas-sociais/interacoes/5/aprovar', { texto: 'Texto novo' });
  });

  it('reprocessa apenas interação que falhou', async () => {
    const harness = await RouterTestingHarness.create();
    const pagina = await harness.navigateByUrl('/atendimento/respostas-sociais', FilaRespostasComponent);
    expect(pagina.podeReprocessar(interacao({ situacao: 2 }))).toBeFalse();
    expect(pagina.podeReprocessar(interacao({ situacao: 7 }))).toBeTrue();
  });

  it('não oferece ações sem a permissão de aprovar', async () => {
    permissoes.set(['respostas_sociais:ler']);
    const harness = await RouterTestingHarness.create();
    const pagina = await harness.navigateByUrl('/atendimento/respostas-sociais', FilaRespostasComponent);
    expect(pagina.editavel(interacao())).toBeFalse();
    expect(pagina.podeAprovarItem(interacao())).toBeFalse();
  });

  const cartao = (harness: RouterTestingHarness, canal: number): RespostaSocialCanalCartaoComponent => {
    const elementos = harness.routeDebugElement!.queryAll(el => el.componentInstance instanceof RespostaSocialCanalCartaoComponent);
    return elementos.map(e => e.componentInstance as RespostaSocialCanalCartaoComponent).find(c => c.canal() === canal)!;
  };

  it('salva a configuração do canal 1 com a versão esperada e mostra o erro da API', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/configuracoes/respostas-sociais', RespostasSociaisConfiguracaoComponent);
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('instagram_manage_comments');
    const comentario = cartao(harness, 1);
    comentario.form.controls.ativo.setValue(true);
    comentario.salvar();
    const corpo = api.put.calls.mostRecent().args[1];
    expect(api.put.calls.mostRecent().args[0]).toBe('/v1/respostas-sociais/config/1');
    expect(corpo.versaoEsperada).toBe('v1');
    expect(corpo.ativo).toBeTrue();

    api.put.and.returnValue(throwError(() => new HttpErrorResponse({ status: 400, error: { sucesso: false, erro: { codigo: 'VALIDACAO', mensagem: 'Selecione a conta do Instagram em Integrações sociais antes de ligar a resposta com IA.' } } })));
    comentario.salvar();
    expect(comentario.erroSalvar()).toContain('Selecione a conta do Instagram');
  });

  it('mostra o cartão do Direct com aviso de reconexão e salva no canal 2 com pausa', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/configuracoes/respostas-sociais', RespostasSociaisConfiguracaoComponent);
    harness.detectChanges();
    const texto = harness.routeNativeElement?.textContent ?? '';
    expect(texto).toContain('Instagram Direct');
    expect(texto).toContain('instagram_manage_messages');
    expect(texto).toContain('Falta permissão');
    const direct = cartao(harness, 2);
    expect(direct.ehConversa()).toBeTrue();
    direct.form.controls.pausaHumanoMin.setValue(90);
    direct.salvar();
    expect(api.put.calls.mostRecent().args[0]).toBe('/v1/respostas-sociais/config/2');
    expect(api.put.calls.mostRecent().args[1].pausaHumanoMin).toBe(90);
    expect(api.put.calls.mostRecent().args[1].responderElogios).toBeFalse();

    direct.form.controls.pausaHumanoMin.setValue(0);
    api.put.calls.reset();
    direct.salvar();
    expect(api.put).not.toHaveBeenCalled();
  });

  it('mostra os dados da empresa só leitura, sem campos de telefone e site, e não envia os citados', async () => {
    permissoes.update(p => [...p, 'configuracoes:ler']);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/configuracoes/respostas-sociais', RespostasSociaisConfiguracaoComponent);
    harness.detectChanges();
    const raiz = harness.routeNativeElement as HTMLElement;
    expect(raiz.querySelector('[data-teste="telefone-empresa"]')?.textContent).toContain('(22) 99999-8888');
    expect(raiz.querySelector('[data-teste="site-empresa"]')?.textContent).toContain('www.exemplo.com.br');
    expect(raiz.querySelector('[data-teste="horario-empresa"]')?.textContent).toContain('dom fechado');
    expect(raiz.querySelector('[data-teste="link-mapa-empresa"]')?.textContent).toContain('https://maps.app.goo.gl/abc123');
    expect(raiz.querySelector('#rs-telefone-1')).toBeNull();
    expect(raiz.querySelector('#rs-site-1')).toBeNull();
    expect(raiz.querySelector('a[href="/configuracoes/dados-empresa"]')).not.toBeNull();
    expect(raiz.querySelector('a[href="/configuracoes/horario-funcionamento"]')).not.toBeNull();
    const comentario = cartao(harness, 1);
    comentario.salvar();
    const corpo = api.put.calls.mostRecent().args[1];
    expect('telefoneCitado' in corpo).toBeFalse();
    expect('siteCitado' in corpo).toBeFalse();
  });

  it('abre no Instagram, troca de aba sem perder o que foi digitado e guarda a aba na URL', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/configuracoes/respostas-sociais', RespostasSociaisConfiguracaoComponent);
    harness.detectChanges();
    const raiz = harness.routeNativeElement as HTMLElement;
    const painel = (n: number) => raiz.querySelectorAll('[role="tabpanel"]')[n] as HTMLElement;
    const botoes = () => Array.from(raiz.querySelectorAll('[role="tab"]')) as HTMLButtonElement[];
    expect(botoes().map(b => b.textContent?.trim())).toEqual(['Instagram', 'Facebook', 'Dados que a IA usa', 'Testar']);
    expect(painel(0).classList.contains('hidden')).toBeFalse();
    expect(painel(1).classList.contains('hidden')).toBeTrue();
    botoes()[2].click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toContain('aba=dados');
    expect(painel(0).classList.contains('hidden')).toBeTrue();
    expect(painel(2).classList.contains('hidden')).toBeFalse();
    botoes()[0].click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).not.toContain('aba=');
    expect(painel(0).classList.contains('hidden')).toBeFalse();
  });

  it('abre direto na aba pedida pela URL e ignora aba que não existe', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/configuracoes/respostas-sociais?aba=testar', RespostasSociaisConfiguracaoComponent);
    harness.detectChanges();
    const raiz = harness.routeNativeElement as HTMLElement;
    expect(raiz.querySelectorAll('[role="tabpanel"]')[3].classList.contains('hidden')).toBeFalse();
    await harness.navigateByUrl('/configuracoes/respostas-sociais?aba=inexistente', RespostasSociaisConfiguracaoComponent);
    harness.detectChanges();
    expect((harness.routeNativeElement as HTMLElement).querySelectorAll('[role="tabpanel"]')[0].classList.contains('hidden')).toBeFalse();
  });

  it('esconde a aba Testar sem a permissão de configurar', async () => {
    permissoes.set(['respostas_sociais:ler']);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/configuracoes/respostas-sociais?aba=testar', RespostasSociaisConfiguracaoComponent);
    harness.detectChanges();
    const raiz = harness.routeNativeElement as HTMLElement;
    expect(Array.from(raiz.querySelectorAll('[role="tab"]')).map(b => b.textContent?.trim())).toEqual(['Instagram', 'Facebook', 'Dados que a IA usa']);
    expect(raiz.querySelectorAll('[role="tabpanel"]')[0].classList.contains('hidden')).toBeFalse();
  });

  it('mostra Não cadastrado e só texto sem a permissão de configurações', async () => {
    api.get.and.callFake((caminho: string) => of(
      caminho.includes('conexao') ? { sucesso: true, dados: { conectada: true, nomeConta: 'Loja', usuarioInstagram: 'loja', podeResponderComentarios: true, podeResponderMensagens: true, podeAssinarWebhook: false, escoposFaltando: [], escoposFaltandoMensagens: [], situacaoConexao: 1, expiraEm: null, urlWebhook: null, tokenVerificacao: null, paginaSelecionada: false, nomePagina: null, podeResponderComentariosFacebook: false, escoposFaltandoComentariosFacebook: [], podeResponderMessenger: false, escoposFaltandoMessenger: [] } }
        : { sucesso: true, dados: configuracao({ telefoneEmpresa: null, siteEmpresa: null, horarioEmpresa: null, linkMapaEmpresa: null }) }));
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/configuracoes/respostas-sociais', RespostasSociaisConfiguracaoComponent);
    harness.detectChanges();
    const raiz = harness.routeNativeElement as HTMLElement;
    expect(raiz.querySelector('[data-teste="telefone-empresa"]')?.textContent).toContain('Não cadastrado');
    expect(raiz.querySelector('[data-teste="site-empresa"]')?.textContent).toContain('Não cadastrado');
    expect(raiz.querySelector('[data-teste="horario-empresa"]')?.textContent).toContain('Não cadastrado');
    expect(raiz.querySelector('[data-teste="link-mapa-empresa"]')?.textContent).toContain('Não cadastrado');
    expect(raiz.querySelector('a[href="/configuracoes/dados-empresa"]')).toBeNull();
    expect(raiz.textContent).toContain('Configurações > Dados da empresa');
  });

  it('mostra a mensagem da API ao ligar o Direct sem a permissão de mensagens', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/configuracoes/respostas-sociais', RespostasSociaisConfiguracaoComponent);
    const direct = cartao(harness, 2);
    api.put.and.returnValue(throwError(() => new HttpErrorResponse({ status: 400, error: { sucesso: false, erro: { codigo: 'VALIDACAO', mensagem: 'Para ligar a resposta com IA no Direct, reconecte o Instagram em Integrações sociais e aceite a permissão de gerenciar mensagens.' } } })));
    direct.form.controls.ativo.setValue(true);
    direct.salvar();
    expect(direct.erroSalvar()).toContain('reconecte o Instagram');
  });

  it('testa um comentário sem gravar', async () => {
    api.post.and.returnValue(of({ sucesso: true, dados: { texto: 'Olá', intencao: 'compra', precisaHumano: false, motivo: null, destinoUsado: 1 } }));
    const harness = await RouterTestingHarness.create();
    const pagina = await harness.navigateByUrl('/configuracoes/respostas-sociais', RespostasSociaisConfiguracaoComponent);
    pagina.teste.setValue({ canal: 1, texto: 'Quanto custa?', nomeAutor: '' });
    pagina.testar();
    expect(api.post).toHaveBeenCalledWith('/v1/respostas-sociais/testar', { canal: 1, texto: 'Quanto custa?', nomeAutor: null });
    expect(pagina.resultadoTeste()?.texto).toBe('Olá');
  });

  it('testa uma mensagem do Direct e mostra a intenção de falar com uma pessoa', async () => {
    api.post.and.returnValue(of({ sucesso: true, dados: { texto: '', intencao: 'atendente', precisaHumano: true, motivo: 'Pediu atendente', destinoUsado: 1 } }));
    const harness = await RouterTestingHarness.create();
    const pagina = await harness.navigateByUrl('/configuracoes/respostas-sociais', RespostasSociaisConfiguracaoComponent);
    pagina.teste.setValue({ canal: 2, texto: 'Quero falar com alguém', nomeAutor: '' });
    pagina.testar();
    harness.detectChanges();
    expect(api.post).toHaveBeenCalledWith('/v1/respostas-sociais/testar', { canal: 2, texto: 'Quero falar com alguém', nomeAutor: null });
    const texto = harness.routeNativeElement?.textContent ?? '';
    expect(texto).toContain('Pediu para falar com uma pessoa');
    expect(texto).toContain('Precisaria de uma pessoa');
  });

  it('assina o webhook e mostra sucesso, aviso parcial e a mensagem de erro do backend', async () => {
    const toast = TestBed.inject(ToastService);
    const sucesso = spyOn(toast, 'sucesso');
    const aviso = spyOn(toast, 'aviso');
    const erro = spyOn(toast, 'erro');
    const harness = await RouterTestingHarness.create();
    const pagina = await harness.navigateByUrl('/configuracoes/respostas-sociais', RespostasSociaisConfiguracaoComponent);
    harness.detectChanges();
    const botoes = () => Array.from(harness.routeNativeElement!.querySelectorAll('button')).filter(b => b.textContent?.trim() === 'Assinar webhook');
    expect(botoes().length).toBe(2);

    api.post.and.returnValue(of({ sucesso: true, camposAssinados: ['comments', 'messages'], camposNaoAssinados: [], parcial: false }));
    pagina.assinarWebhook();
    expect(api.post).toHaveBeenCalledWith('/v1/respostas-sociais/conexao/webhook/assinar', {});
    expect(sucesso).toHaveBeenCalledWith('Webhook assinado: comentários e mensagens.');
    expect(pagina.assinando()).toBeFalse();

    api.post.and.returnValue(of({ sucesso: true, camposAssinados: ['messages'], camposNaoAssinados: ['comments'], parcial: true }));
    pagina.assinarWebhook();
    expect(aviso).toHaveBeenCalledWith('Mensagens assinadas. Os comentários ficam assinados pelo painel da Meta.');

    api.post.and.returnValue(throwError(() => new HttpErrorResponse({ status: 503, error: { sucesso: false, erro: { codigo: 'EXTERNO', mensagem: 'A Meta não respondeu. Tente de novo.' } } })));
    const erroServidor = spyOn(toast, 'erroServidor').and.callThrough();
    pagina.assinarWebhook();
    expect(toast.mensagemServidor(erroServidor.calls.mostRecent().args[0], 'x')).toContain('A Meta não respondeu');
    expect(erro).toHaveBeenCalled();
  });

  it('esconde o botão Assinar webhook sem a permissão de configurar', async () => {
    permissoes.set(['respostas_sociais:ler']);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/configuracoes/respostas-sociais', RespostasSociaisConfiguracaoComponent);
    harness.detectChanges();
    expect(Array.from(harness.routeNativeElement!.querySelectorAll('button')).some(b => b.textContent?.trim() === 'Assinar webhook')).toBeFalse();
  });

  it('mostra os cartões do Facebook e do Messenger com a Página e as permissões que faltam', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/configuracoes/respostas-sociais?aba=facebook', RespostasSociaisConfiguracaoComponent);
    harness.detectChanges();
    const texto = harness.routeNativeElement?.textContent ?? '';
    expect(texto).toContain('Pagina Loja');
    expect(texto).toContain('Comentários do Facebook');
    expect(texto).toContain('Messenger');
    expect(texto).toContain('pages_manage_engagement');
    expect(texto).toContain('pages_messaging');
    expect(texto).toContain('objeto Page');
    expect(texto).toContain('feed e messages');
    const facebook = cartao(harness, 3);
    const messenger = cartao(harness, 4);
    expect(facebook.ehFacebook()).toBeTrue();
    expect(facebook.ehConversa()).toBeFalse();
    expect(messenger.ehConversa()).toBeTrue();
    messenger.form.controls.pausaHumanoMin.setValue(45);
    messenger.salvar();
    expect(api.put.calls.mostRecent().args[0]).toBe('/v1/respostas-sociais/config/4');
    expect(api.put.calls.mostRecent().args[1].pausaHumanoMin).toBe(45);
    facebook.salvar();
    expect(api.put.calls.mostRecent().args[0]).toBe('/v1/respostas-sociais/config/3');
  });

  it('manda selecionar a Página quando ela não está selecionada', async () => {
    api.get.and.callFake((caminho: string) => of(
      caminho.includes('conexao') ? { sucesso: true, dados: { conectada: true, nomeConta: 'Loja', usuarioInstagram: 'loja', podeResponderComentarios: true, podeResponderMensagens: true, podeAssinarWebhook: true, escoposFaltando: [], escoposFaltandoMensagens: [], situacaoConexao: 1, expiraEm: null, urlWebhook: 'u', tokenVerificacao: 't', paginaSelecionada: false, nomePagina: null, podeResponderComentariosFacebook: false, escoposFaltandoComentariosFacebook: [], podeResponderMessenger: false, escoposFaltandoMessenger: [] } }
        : { sucesso: true, dados: configuracao() }));
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/configuracoes/respostas-sociais?aba=facebook', RespostasSociaisConfiguracaoComponent);
    harness.detectChanges();
    const texto = harness.routeNativeElement?.textContent ?? '';
    expect(texto).toContain('Selecione a Página do Facebook');
    expect(texto).toContain('Página não selecionada');
    expect(cartao(harness, 3).podeResponder()).toBeFalse();
  });

  it('lista os quatro canais no filtro e rotula a fila pelo nome do canal', async () => {
    api.getPaginado.and.returnValue(of({ sucesso: true, dados: { dados: [interacao({ canal: 4 })], paginaAtual: 1, totalPaginas: 1, totalRegistros: 1, registrosPorPagina: 10 } }));
    const harness = await RouterTestingHarness.create();
    const pagina = await harness.navigateByUrl('/atendimento/respostas-sociais', FilaRespostasComponent);
    harness.detectChanges();
    expect(pagina.opcoesCanal.map(o => o.rotulo)).toEqual(['Instagram comentários', 'Instagram Direct', 'Facebook comentários', 'Messenger']);
    expect(harness.routeNativeElement?.textContent).toContain('Messenger ·');
    expect(pagina.ehDirect(interacao({ canal: 4 }))).toBeTrue();
    expect(pagina.ehDirect(interacao({ canal: 3 }))).toBeFalse();
  });

  it('filtra a fila pelo canal Direct', async () => {
    const harness = await RouterTestingHarness.create();
    const pagina = await harness.navigateByUrl('/atendimento/respostas-sociais', FilaRespostasComponent);
    pagina.filtro = { canal: 2 };
    pagina.aplicarFiltros();
    expect(api.getPaginado.calls.mostRecent().args[2]).toEqual({ canal: 2, situacao: undefined });
  });

  it('mostra quando a resposta foi enviada e se foi pela IA, sem isso nas linhas de eco', async () => {
    api.getPaginado.and.returnValue(of({ sucesso: true, dados: { dados: [
      interacao({ id: 1, situacao: 4, respostaEnviadaEm: '2026-12-11T15:30:00Z', respostaAutomatica: true }),
      interacao({ id: 2, situacao: 4, respostaEnviadaEm: '2026-12-11T16:45:00Z', respostaAutomatica: false }),
      interacao({ id: 3, situacao: 5, eco: true, respostaTexto: null, respostaEnviadaEm: '2026-12-11T17:00:00Z' })
    ], paginaAtual: 1, totalPaginas: 1, totalRegistros: 3, registrosPorPagina: 10 } }));
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/atendimento/respostas-sociais', FilaRespostasComponent);
    harness.detectChanges();
    const texto = harness.routeNativeElement?.textContent ?? '';
    expect(texto).toContain('Enviada em 11/12/2026 12:30 · pela IA');
    expect(texto).toContain('Enviada em 11/12/2026 13:45');
    expect(texto).not.toContain('11/12/2026 14:00');
    expect((texto.match(/Enviada em/g) ?? []).length).toBe(2);
  });

  it('rotula a mensagem da loja e esconde as ações', async () => {
    api.getPaginado.and.returnValue(of({ sucesso: true, dados: { dados: [interacao({ id: 8, canal: 2, eco: true, situacao: 5, nomeAutor: null, respostaTexto: null, texto: 'Já separei seu pedido', intencao: null, motivoHumano: 'Mensagem enviada pela equipe.' })], paginaAtual: 1, totalPaginas: 1, totalRegistros: 1, registrosPorPagina: 10 } }));
    const harness = await RouterTestingHarness.create();
    const pagina = await harness.navigateByUrl('/atendimento/respostas-sociais', FilaRespostasComponent);
    harness.detectChanges();
    const item = pagina.itens()[0];
    expect(harness.routeNativeElement?.textContent).toContain('Mensagem da loja');
    expect(pagina.editavel(item)).toBeFalse();
    expect(pagina.podeIgnorar(item)).toBeFalse();
    expect(pagina.podeReprocessar({ ...item, situacao: 7 })).toBeFalse();
  });

  it('mostra a mensagem da API quando a janela de 24 horas venceu e mantém a tela', async () => {
    api.getPaginado.and.returnValue(of({ sucesso: true, dados: { dados: [interacao({ canal: 2, situacao: 2, motivoHumano: 'Janela de 24 horas' })], paginaAtual: 1, totalPaginas: 1, totalRegistros: 1, registrosPorPagina: 10 } }));
    api.post.and.callFake((caminho: string) => caminho.includes('/aprovar')
      ? throwError(() => new HttpErrorResponse({ status: 409, error: { sucesso: false, erro: { codigo: 'CONFLITO', mensagem: 'Passaram mais de 24 horas desde a última mensagem do cliente.' } } }))
      : of({ sucesso: true, dados: interacao() }));
    const toast = TestBed.inject(ToastService);
    const espiao = spyOn(toast, 'erroServidor').and.callThrough();
    const harness = await RouterTestingHarness.create();
    const pagina = await harness.navigateByUrl('/atendimento/respostas-sociais', FilaRespostasComponent);
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Janela de 24 horas');
    await pagina.aprovar(pagina.itens()[0]);
    expect(espiao).toHaveBeenCalled();
    expect(toast.mensagemServidor(espiao.calls.mostRecent().args[0], 'x')).toContain('Passaram mais de 24 horas');
    expect(pagina.itens().length).toBe(1);
    expect(pagina.processando()).toBeNull();
  });
});
