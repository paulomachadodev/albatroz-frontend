import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/auth/auth.service';
import { ConfirmService } from '../../core/feedback/confirm.service';
import { EmpresaFlagsService } from '../../core/empresa/empresa-flags.service';
import { ApiService } from '../../core/http/api.service';
import { CONFIGURACOES_ROUTES } from '../administracao/configuracoes/configuracoes.routes';
import { RespostasSociaisConfiguracaoComponent } from '../administracao/configuracoes/pages/configuracoes-pagina/respostas-sociais-configuracao.component';
import { InteracaoSocial, RespostaSocialConfig } from './models/respostas-sociais.model';
import { FilaRespostasComponent } from './pages/fila-respostas/fila-respostas.component';
import { RESPOSTAS_SOCIAIS_ROUTES } from './respostas-sociais.routes';

const configuracao = (extra: Partial<RespostaSocialConfig> = {}): RespostaSocialConfig => ({
  canal: 1, ativo: false, publicarSemAprovacao: false, responderElogios: false, ocultarSpam: false, usarPrimeiroNome: true, usarEmojis: false,
  destinoCompra: 3, bioComLink: false, telefoneCitado: null, siteCitado: null, esperaRespostaSeg: 30, pausaHumanoMin: 15, tamanhoMaximo: 300,
  tom: null, assinatura: null, palavrasBloqueadas: null, instrucoes: null, desligadaEm: null, versao: 'v1', existe: true, ...extra
});

const interacao = (extra: Partial<InteracaoSocial> = {}): InteracaoSocial => ({
  id: 5, canal: 1, idExterno: 'x', nomeAutor: 'Ana', texto: 'Quanto custa?', recebidoEm: '2026-12-11T12:00:00Z', situacao: 2, intencao: 'compra',
  respostaTexto: 'Chame no WhatsApp', respostaGeradaEm: null, respostaEnviadaEm: null, respostaAutomatica: false, motivoHumano: null,
  erroSanitizado: null, tentativas: 0, atualizadoEm: '2026-12-11T12:00:00Z', ...extra
});

describe('Respostas nas redes sociais', () => {
  const permissoes = signal<string[]>([]);
  let api: { get: jasmine.Spy; getPaginado: jasmine.Spy; post: jasmine.Spy; put: jasmine.Spy };

  beforeEach(() => {
    permissoes.set(['respostas_sociais:ler', 'respostas_sociais:aprovar', 'respostas_sociais:configurar']);
    api = {
      get: jasmine.createSpy('get').and.callFake((caminho: string) => of(
        caminho.includes('conexao') ? { sucesso: true, dados: { conectada: true, nomeConta: 'Loja', usuarioInstagram: 'loja', podeResponderComentarios: false, podeAssinarWebhook: true, escoposFaltando: ['instagram_manage_comments'], situacaoConexao: 1, expiraEm: null, urlWebhook: 'https://api/webhook', tokenVerificacao: 'tok' } }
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

  it('salva a configuração com a versão esperada e mostra o erro da API', async () => {
    const harness = await RouterTestingHarness.create();
    const pagina = await harness.navigateByUrl('/configuracoes/respostas-sociais', RespostasSociaisConfiguracaoComponent);
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('instagram_manage_comments');
    pagina.form.controls.ativo.setValue(true);
    pagina.salvar();
    const corpo = api.put.calls.mostRecent().args[1];
    expect(api.put.calls.mostRecent().args[0]).toBe('/v1/respostas-sociais/config/1');
    expect(corpo.versaoEsperada).toBe('v1');
    expect(corpo.ativo).toBeTrue();

    api.put.and.returnValue(throwError(() => new HttpErrorResponse({ status: 400, error: { sucesso: false, erro: { codigo: 'VALIDACAO', mensagem: 'Selecione a conta do Instagram em Integrações sociais antes de ligar a resposta com IA.' } } })));
    pagina.salvar();
    expect(pagina.erroSalvar()).toContain('Selecione a conta do Instagram');
  });

  it('testa um comentário sem gravar', async () => {
    api.post.and.returnValue(of({ sucesso: true, dados: { texto: 'Olá', intencao: 'compra', precisaHumano: false, motivo: null, destinoUsado: 1 } }));
    const harness = await RouterTestingHarness.create();
    const pagina = await harness.navigateByUrl('/configuracoes/respostas-sociais', RespostasSociaisConfiguracaoComponent);
    pagina.teste.setValue({ texto: 'Quanto custa?', nomeAutor: '' });
    pagina.testar();
    expect(api.post).toHaveBeenCalledWith('/v1/respostas-sociais/testar', { canal: 1, texto: 'Quanto custa?', nomeAutor: null });
    expect(pagina.resultadoTeste()?.texto).toBe('Olá');
  });
});
