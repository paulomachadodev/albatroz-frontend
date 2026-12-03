import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { ConfirmService } from '../../../core/feedback/confirm.service';
import { ToastService } from '../../../core/feedback/toast.service';
import { ApiService } from '../../../core/http/api.service';
import { ALVO_WEBHOOK_META, QUALIDADE_WHATSAPP_META, SITUACAO_WHATSAPP_META, WhatsappMetaConexao, WhatsappMetaSaude, WhatsappMetaWebhook, apresentarSaudeWhatsappMeta, apresentarWhatsappMeta, nomeQualidadeWhatsappMeta, traduzirLimiteMensagens, validarEnderecoWebhook } from './models/whatsapp-meta.model';
import { WhatsappMetaWebhookComponent } from './pages/configuracoes-pagina/whatsapp-meta-webhook.component';
import { WhatsappMetaService } from './services/whatsapp-meta.service';

const conexao = (extra: Partial<WhatsappMetaConexao> = {}): WhatsappMetaConexao => ({
  configurada: true, aplicativoConfigurado: true, wabaId: '123456', phoneNumberId: '654321', tokenAcessoFinal: '3456', tokenVerificacaoFinal: 'o-1',
  situacao: SITUACAO_WHATSAPP_META.NaoValidada, numeroExibicao: null, nomeVerificado: null, qualidade: QUALIDADE_WHATSAPP_META.Desconhecida, validadaEm: null, ultimoErro: null, versao: 'v1', ...extra
});

const saude = (extra: Partial<WhatsappMetaSaude> = {}): WhatsappMetaSaude => ({
  numeroExibicao: '+55 22 98826-8614', nomeVerificado: 'Albatroz Papelaria', statusNumero: 'CONNECTED', statusNome: 'APPROVED', qualidade: QUALIDADE_WHATSAPP_META.Alta,
  limiteMensagens: 'TIER_250', statusCodigoVerificacao: 'VERIFIED', verificacaoEmpresa: 'not_verified', revisaoConta: 'APPROVED', paisConta: 'BR', modoConta: 'LIVE',
  consultadoEm: '2026-12-03T12:00:00Z', ...extra
});

const valorDe = (itens: { rotulo: string; valor: string }[], rotulo: string) => itens.find(item => item.rotulo === rotulo)?.valor;

describe('WhatsApp (API oficial)', () => {
  it('apresenta cada situação em português e com a cor certa', () => {
    expect(apresentarWhatsappMeta(null).titulo).toBe('Verificando a conexão…');
    expect(apresentarWhatsappMeta(conexao({ configurada: false }))).toEqual(jasmine.objectContaining({ titulo: 'API oficial ainda não conectada', cor: 'cinza' }));
    expect(apresentarWhatsappMeta(conexao())).toEqual(jasmine.objectContaining({ titulo: 'Conexão ainda não validada', cor: 'cinza' }));
    expect(apresentarWhatsappMeta(conexao({ situacao: SITUACAO_WHATSAPP_META.Falha, ultimoErro: 'O token de acesso é inválido ou expirou.' })))
      .toEqual(jasmine.objectContaining({ titulo: 'A Meta recusou a conexão', cor: 'vermelho', detalhe: 'O token de acesso é inválido ou expirou.' }));
  });

  it('mostra número, nome e qualidade quando validada', () => {
    const resultado = apresentarWhatsappMeta(conexao({ situacao: SITUACAO_WHATSAPP_META.Validada, numeroExibicao: '+55 22 98826-8614', nomeVerificado: 'Albatroz Papelaria', qualidade: QUALIDADE_WHATSAPP_META.Alta }));
    expect(resultado).toEqual(jasmine.objectContaining({ titulo: 'Conexão validada', cor: 'verde' }));
    expect(resultado.detalhe).toBe('+55 22 98826-8614 · Albatroz Papelaria · Qualidade alta');
  });

  it('nomeia a qualidade do número', () => {
    expect(nomeQualidadeWhatsappMeta(QUALIDADE_WHATSAPP_META.Media)).toBe('Média');
    expect(nomeQualidadeWhatsappMeta(QUALIDADE_WHATSAPP_META.Baixa)).toBe('Baixa');
    expect(nomeQualidadeWhatsappMeta(QUALIDADE_WHATSAPP_META.Desconhecida)).toBe('Ainda não informada');
  });
});

describe('Saúde do número', () => {
  it('traduz os valores da Meta para português', () => {
    const itens = apresentarSaudeWhatsappMeta(saude());
    expect(valorDe(itens, 'Situação do número')).toBe('Conectado');
    expect(valorDe(itens, 'Aprovação do nome')).toBe('Aprovado');
    expect(valorDe(itens, 'Qualidade')).toBe('Alta');
    expect(valorDe(itens, 'Limite de mensagens')).toBe('250 conversas por 24 h');
    expect(valorDe(itens, 'Código de verificação')).toBe('Verificado');
    expect(valorDe(itens, 'Verificação da empresa')).toBe('Não verificada');
    expect(valorDe(itens, 'Revisão da conta')).toBe('Aprovada');
    expect(valorDe(itens, 'País da conta')).toBe('Brasil');
    expect(valorDe(itens, 'Modo da conta')).toBe('Produção');
  });

  it('traduz outros estados e mantém o valor cru quando desconhecido', () => {
    const itens = apresentarSaudeWhatsappMeta(saude({ statusNome: 'PENDING_REVIEW', verificacaoEmpresa: 'VERIFIED', statusNumero: 'NOVO_ESTADO', paisConta: 'JP', modoConta: 'SANDBOX' }));
    expect(valorDe(itens, 'Aprovação do nome')).toBe('Em análise');
    expect(valorDe(itens, 'Verificação da empresa')).toBe('Verificada');
    expect(valorDe(itens, 'Situação do número')).toBe('NOVO_ESTADO');
    expect(valorDe(itens, 'País da conta')).toBe('JP');
    expect(valorDe(itens, 'Modo da conta')).toBe('Teste');
    expect(apresentarSaudeWhatsappMeta(saude({ statusNome: 'DECLINED' })).find(item => item.rotulo === 'Aprovação do nome')?.valor).toBe('Recusado');
  });

  it('mostra "Não informado" para valores nulos', () => {
    const itens = apresentarSaudeWhatsappMeta(saude({
      numeroExibicao: null, nomeVerificado: null, statusNumero: null, statusNome: null, limiteMensagens: null, statusCodigoVerificacao: null,
      verificacaoEmpresa: null, revisaoConta: null, paisConta: null, modoConta: null, qualidade: QUALIDADE_WHATSAPP_META.Desconhecida
    }));
    expect(itens.filter(item => item.valor === 'Não informado').length).toBe(10);
    expect(valorDe(itens, 'Qualidade')).toBe('Ainda não informada');
  });

  it('traduz os limites de mensagens', () => {
    expect(traduzirLimiteMensagens('TIER_1K')).toBe('1.000 conversas por 24 h');
    expect(traduzirLimiteMensagens('TIER_100K')).toBe('100.000 conversas por 24 h');
    expect(traduzirLimiteMensagens('TIER_UNLIMITED')).toBe('Sem limite');
    expect(traduzirLimiteMensagens('OUTRO')).toBe('OUTRO');
    expect(traduzirLimiteMensagens(null)).toBe('Não informado');
  });
});

describe('Endereço do webhook', () => {
  it('aceita endereço https válido', () => {
    expect(validarEnderecoWebhook('https://api.exemplo.com.br/webhook')).toBeNull();
  });

  it('recusa vazio, http, texto solto, usuário e senha', () => {
    expect(validarEnderecoWebhook('  ')).toBe('Informe o endereço.');
    expect(validarEnderecoWebhook('http://api.exemplo.com.br')).toBe('O endereço precisa começar com https://.');
    expect(validarEnderecoWebhook('api.exemplo.com.br')).toBe('Endereço inválido.');
    expect(validarEnderecoWebhook('https://usuario:senha@api.exemplo.com.br')).toBe('Não use usuário e senha no endereço.');
    expect(validarEnderecoWebhook('https://usuario@api.exemplo.com.br')).toBe('Não use usuário e senha no endereço.');
  });

  it('recusa endereço acima de 200 caracteres', () => {
    expect(validarEnderecoWebhook(`https://exemplo.com/${'a'.repeat(181)}`)).toBe('Use no máximo 200 caracteres.');
    expect(validarEnderecoWebhook(`https://exemplo.com/${'a'.repeat(180)}`)).toBeNull();
  });
});

describe('Serviço WhatsApp (API oficial)', () => {
  let api: { get: jasmine.Spy; post: jasmine.Spy; delete: jasmine.Spy };
  let servico: WhatsappMetaService;

  beforeEach(() => {
    api = { get: jasmine.createSpy('get').and.returnValue(of({ sucesso: true })), post: jasmine.createSpy('post').and.returnValue(of(null)), delete: jasmine.createSpy('delete').and.returnValue(of(null)) };
    TestBed.configureTestingModule({ providers: [{ provide: ApiService, useValue: api }] });
    servico = TestBed.inject(WhatsappMetaService);
  });

  it('consulta saúde e webhook', () => {
    servico.obterSaude().subscribe();
    servico.obterWebhook().subscribe();
    expect(api.get).toHaveBeenCalledWith('/v1/whatsapp-meta/saude');
    expect(api.get).toHaveBeenCalledWith('/v1/whatsapp-meta/webhook');
  });

  it('trata resposta 204 como sucesso', done => {
    servico.assinarWebhook().subscribe(resposta => {
      expect(api.post).toHaveBeenCalledWith('/v1/whatsapp-meta/webhook/assinar', null);
      expect(resposta.sucesso).toBeTrue();
      done();
    });
  });

  it('envia o corpo da alteração e o alvo da remoção', () => {
    servico.alterarEnderecoWebhook({ alvo: ALVO_WEBHOOK_META.Numero, endereco: 'https://exemplo.com', confirmacao: true }).subscribe();
    servico.removerEnderecoWebhook(ALVO_WEBHOOK_META.Conta).subscribe();
    expect(api.post).toHaveBeenCalledWith('/v1/whatsapp-meta/webhook/override', { alvo: 2, endereco: 'https://exemplo.com', confirmacao: true });
    expect(api.delete).toHaveBeenCalledWith('/v1/whatsapp-meta/webhook/override?alvo=1');
  });
});

describe('Aba Webhook', () => {
  const webhook: WhatsappMetaWebhook = { enderecoSugerido: 'https://api.exemplo.com.br/webhook', assinado: false, overrideConta: 'https://conta.exemplo.com', overrideNumero: null };
  let permissoes: ReturnType<typeof signal<string[]>>;
  let servico: jasmine.SpyObj<WhatsappMetaService>;
  let confirmar: jasmine.Spy;

  const criar = () => {
    const fixture = TestBed.createComponent(WhatsappMetaWebhookComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    permissoes = signal(['whatsapp_meta:ler']);
    servico = jasmine.createSpyObj<WhatsappMetaService>('WhatsappMetaService', ['obterWebhook', 'assinarWebhook', 'alterarEnderecoWebhook', 'removerEnderecoWebhook']);
    servico.obterWebhook.and.returnValue(of({ sucesso: true, dados: webhook }));
    servico.assinarWebhook.and.returnValue(of({ sucesso: true }));
    servico.alterarEnderecoWebhook.and.returnValue(of({ sucesso: true }));
    servico.removerEnderecoWebhook.and.returnValue(of({ sucesso: true }));
    confirmar = jasmine.createSpy('confirmar').and.resolveTo(true);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: WhatsappMetaService, useValue: servico },
        { provide: ConfirmService, useValue: { confirmar } },
        { provide: ToastService, useValue: { sucesso: jasmine.createSpy(), erro: jasmine.createSpy(), erroServidor: jasmine.createSpy(), mensagemServidor: (_: unknown, padrao: string) => padrao } },
        { provide: AuthService, useValue: { usuario: signal({ id: 1 }), empresaIdAtual: signal(1), temPermissao: (permissao: string) => permissoes().includes(permissao) } }
      ]
    });
  });

  it('sem permissão de administrar mostra os endereços só para leitura', () => {
    const texto = (criar().nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('https://conta.exemplo.com');
    expect(texto).toContain('Usa o padrão do aplicativo');
    expect(texto).not.toContain('Alterar endereço');
    expect(texto).not.toContain('Remover endereço');
    expect(texto).not.toContain('Assinar o aplicativo');
  });

  it('avisa quando o endereço sugerido não está configurado', () => {
    servico.obterWebhook.and.returnValue(of({ sucesso: true, dados: { ...webhook, enderecoSugerido: null } }));
    const texto = (criar().nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Endereço público da API ainda não configurado no servidor.');
    expect(texto).not.toContain('Copiar');
  });

  it('assina o aplicativo com permissão de editar', () => {
    permissoes.set(['whatsapp_meta:ler', 'whatsapp_meta:editar']);
    const fixture = criar();
    fixture.componentInstance.assinar();
    expect(servico.assinarWebhook).toHaveBeenCalled();
  });

  it('não altera o endereço sem confirmar e envia confirmacao true ao confirmar', async () => {
    permissoes.set(['whatsapp_meta:ler', 'whatsapp_meta:administrar']);
    const fixture = criar();
    fixture.componentInstance.form.patchValue({ alvo: ALVO_WEBHOOK_META.Numero, endereco: 'https://novo.exemplo.com' });
    confirmar.and.resolveTo(false);
    await fixture.componentInstance.alterar();
    expect(servico.alterarEnderecoWebhook).not.toHaveBeenCalled();
    confirmar.and.resolveTo(true);
    await fixture.componentInstance.alterar();
    expect(confirmar.calls.mostRecent().args[1]).toBe('Alterar o endereço do webhook pode parar o recebimento de mensagens se o endereço estiver errado.');
    expect(servico.alterarEnderecoWebhook).toHaveBeenCalledWith({ alvo: ALVO_WEBHOOK_META.Numero, endereco: 'https://novo.exemplo.com', confirmacao: true });
  });

  it('não envia endereço inválido nem sem permissão', async () => {
    const fixture = criar();
    fixture.componentInstance.form.patchValue({ endereco: 'https://novo.exemplo.com' });
    await fixture.componentInstance.alterar();
    permissoes.set(['whatsapp_meta:ler', 'whatsapp_meta:administrar']);
    fixture.componentInstance.form.patchValue({ endereco: 'http://inseguro.com' });
    await fixture.componentInstance.alterar();
    expect(confirmar).not.toHaveBeenCalled();
    expect(servico.alterarEnderecoWebhook).not.toHaveBeenCalled();
  });

  it('remove o endereço só depois de confirmar', async () => {
    permissoes.set(['whatsapp_meta:ler', 'whatsapp_meta:administrar']);
    const fixture = criar();
    confirmar.and.resolveTo(false);
    await fixture.componentInstance.remover(ALVO_WEBHOOK_META.Conta);
    expect(servico.removerEnderecoWebhook).not.toHaveBeenCalled();
    confirmar.and.resolveTo(true);
    await fixture.componentInstance.remover(ALVO_WEBHOOK_META.Conta);
    expect(servico.removerEnderecoWebhook).toHaveBeenCalledWith(ALVO_WEBHOOK_META.Conta);
  });
});
