import { QUALIDADE_WHATSAPP_META, SITUACAO_WHATSAPP_META, WhatsappMetaConexao, apresentarWhatsappMeta, nomeQualidadeWhatsappMeta } from './models/whatsapp-meta.model';

const conexao = (extra: Partial<WhatsappMetaConexao> = {}): WhatsappMetaConexao => ({
  configurada: true, appId: '2918822215156099', appSecretFinal: '3456', wabaId: '123456', phoneNumberId: '654321', tokenAcessoFinal: '3456', tokenVerificacaoFinal: 'o-1',
  situacao: SITUACAO_WHATSAPP_META.NaoValidada, numeroExibicao: null, nomeVerificado: null, qualidade: QUALIDADE_WHATSAPP_META.Desconhecida, validadaEm: null, ultimoErro: null, versao: 'v1', ...extra
});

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
