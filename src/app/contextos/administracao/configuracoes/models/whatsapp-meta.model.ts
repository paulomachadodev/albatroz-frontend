export const SITUACAO_WHATSAPP_META = { NaoValidada: 0, Validada: 1, Falha: 2 } as const;
export type SituacaoWhatsappMeta = (typeof SITUACAO_WHATSAPP_META)[keyof typeof SITUACAO_WHATSAPP_META];

export const QUALIDADE_WHATSAPP_META = { Desconhecida: 0, Alta: 1, Media: 2, Baixa: 3 } as const;
export type QualidadeWhatsappMeta = (typeof QUALIDADE_WHATSAPP_META)[keyof typeof QUALIDADE_WHATSAPP_META];

export interface WhatsappMetaConexao {
  configurada: boolean;
  appId: string | null;
  appSecretFinal: string | null;
  wabaId: string | null;
  phoneNumberId: string | null;
  tokenAcessoFinal: string | null;
  tokenVerificacaoFinal: string | null;
  situacao: SituacaoWhatsappMeta;
  numeroExibicao: string | null;
  nomeVerificado: string | null;
  qualidade: QualidadeWhatsappMeta;
  validadaEm: string | null;
  ultimoErro: string | null;
  versao: string | null;
}

export interface WhatsappMetaConexaoRequisicao {
  appId: string;
  appSecret: string | null;
  wabaId: string;
  phoneNumberId: string;
  tokenAcesso: string | null;
  tokenVerificacao: string | null;
  versaoEsperada: string | null;
}

export interface WhatsappMetaTeste {
  mensagemId: string;
}

export interface ApresentacaoWhatsappMeta {
  titulo: string;
  detalhe: string;
  cor: 'verde' | 'vermelho' | 'cinza';
  icone: string;
}

export function nomeQualidadeWhatsappMeta(qualidade: QualidadeWhatsappMeta): string {
  switch (qualidade) {
    case QUALIDADE_WHATSAPP_META.Alta: return 'Alta';
    case QUALIDADE_WHATSAPP_META.Media: return 'Média';
    case QUALIDADE_WHATSAPP_META.Baixa: return 'Baixa';
    default: return 'Ainda não informada';
  }
}

export function apresentarWhatsappMeta(conexao: WhatsappMetaConexao | null): ApresentacaoWhatsappMeta {
  if (!conexao) return { titulo: 'Verificando a conexão…', detalhe: '', cor: 'cinza', icone: 'sync' };
  if (!conexao.configurada) return { titulo: 'API oficial ainda não conectada', detalhe: 'Preencha os dados abaixo para conectar.', cor: 'cinza', icone: 'link_off' };
  if (conexao.situacao === SITUACAO_WHATSAPP_META.Validada) {
    return {
      titulo: 'Conexão validada',
      detalhe: [conexao.numeroExibicao, conexao.nomeVerificado, `Qualidade ${nomeQualidadeWhatsappMeta(conexao.qualidade).toLowerCase()}`].filter(Boolean).join(' · '),
      cor: 'verde', icone: 'check_circle'
    };
  }
  if (conexao.situacao === SITUACAO_WHATSAPP_META.Falha) {
    return { titulo: 'A Meta recusou a conexão', detalhe: conexao.ultimoErro ?? 'Confira os dados e teste de novo.', cor: 'vermelho', icone: 'error' };
  }
  return { titulo: 'Conexão ainda não validada', detalhe: 'Toque em Testar conexão.', cor: 'cinza', icone: 'help' };
}
