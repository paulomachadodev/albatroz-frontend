export const SITUACAO_WHATSAPP_META = { NaoValidada: 0, Validada: 1, Falha: 2 } as const;
export type SituacaoWhatsappMeta = (typeof SITUACAO_WHATSAPP_META)[keyof typeof SITUACAO_WHATSAPP_META];

export const QUALIDADE_WHATSAPP_META = { Desconhecida: 0, Alta: 1, Media: 2, Baixa: 3 } as const;
export type QualidadeWhatsappMeta = (typeof QUALIDADE_WHATSAPP_META)[keyof typeof QUALIDADE_WHATSAPP_META];

export interface WhatsappMetaConexao {
  configurada: boolean;
  aplicativoConfigurado: boolean;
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

export interface WhatsappMetaSaude {
  numeroExibicao: string | null;
  nomeVerificado: string | null;
  statusNumero: string | null;
  statusNome: string | null;
  qualidade: QualidadeWhatsappMeta;
  limiteMensagens: string | null;
  statusCodigoVerificacao: string | null;
  verificacaoEmpresa: string | null;
  revisaoConta: string | null;
  paisConta: string | null;
  modoConta: string | null;
  consultadoEm: string;
}

export interface ItemSaudeWhatsappMeta {
  rotulo: string;
  valor: string;
}

export const ALVO_WEBHOOK_META = { Conta: 1, Numero: 2 } as const;
export type AlvoWebhookMeta = (typeof ALVO_WEBHOOK_META)[keyof typeof ALVO_WEBHOOK_META];

export interface WhatsappMetaWebhook {
  enderecoSugerido: string | null;
  assinado: boolean;
  overrideConta: string | null;
  overrideNumero: string | null;
}

export interface WhatsappMetaWebhookOverrideRequisicao {
  alvo: AlvoWebhookMeta;
  endereco: string;
  confirmacao: boolean;
}

export const OPCOES_ALVO_WEBHOOK_META = [
  { valor: ALVO_WEBHOOK_META.Conta, rotulo: 'Conta' },
  { valor: ALVO_WEBHOOK_META.Numero, rotulo: 'Número' }
];

export const TAMANHO_MAXIMO_ENDERECO_WEBHOOK = 200;

const STATUS_NUMERO: Record<string, string> = {
  CONNECTED: 'Conectado', DISCONNECTED: 'Desconectado', PENDING: 'Pendente', FLAGGED: 'Sinalizado', RESTRICTED: 'Restrito',
  BANNED: 'Banido', DELETED: 'Excluído', MIGRATED: 'Migrado', OFFLINE: 'Fora do ar', UNVERIFIED: 'Não verificado', UNKNOWN: 'Desconhecido'
};
const STATUS_NOME: Record<string, string> = {
  APPROVED: 'Aprovado', AVAILABLE_WITHOUT_REVIEW: 'Disponível sem análise', DECLINED: 'Recusado', EXPIRED: 'Expirado', PENDING_REVIEW: 'Em análise', NONE: 'Nenhum'
};
const STATUS_CODIGO: Record<string, string> = { VERIFIED: 'Verificado', NOT_VERIFIED: 'Não verificado', EXPIRED: 'Expirado' };
const VERIFICACAO_EMPRESA: Record<string, string> = {
  VERIFIED: 'Verificada', NOT_VERIFIED: 'Não verificada', PENDING: 'Em análise', PENDING_SUBMISSION: 'Aguardando envio', REJECTED: 'Recusada', FAILED: 'Falhou', EXPIRED: 'Expirada'
};
const REVISAO_CONTA: Record<string, string> = { APPROVED: 'Aprovada', PENDING: 'Em análise', REJECTED: 'Recusada' };
const MODO_CONTA: Record<string, string> = { LIVE: 'Produção', SANDBOX: 'Teste' };
const PAISES: Record<string, string> = { BR: 'Brasil', US: 'Estados Unidos', PT: 'Portugal', AR: 'Argentina' };

function traduzir(mapa: Record<string, string>, valor: string | null): string {
  if (!valor) return 'Não informado';
  return mapa[valor.trim().toUpperCase()] ?? valor;
}

export function traduzirLimiteMensagens(valor: string | null): string {
  if (!valor) return 'Não informado';
  const normalizado = valor.trim().toUpperCase();
  if (normalizado === 'TIER_UNLIMITED' || normalizado === 'UNLIMITED') return 'Sem limite';
  const encontrado = /^TIER_(\d+)(K?)$/.exec(normalizado);
  if (!encontrado) return valor;
  const quantidade = Number(encontrado[1]) * (encontrado[2] ? 1000 : 1);
  return `${quantidade.toLocaleString('pt-BR')} conversas por 24 h`;
}

export function apresentarSaudeWhatsappMeta(saude: WhatsappMetaSaude): ItemSaudeWhatsappMeta[] {
  return [
    { rotulo: 'Número', valor: saude.numeroExibicao ?? 'Não informado' },
    { rotulo: 'Nome verificado', valor: saude.nomeVerificado ?? 'Não informado' },
    { rotulo: 'Situação do número', valor: traduzir(STATUS_NUMERO, saude.statusNumero) },
    { rotulo: 'Aprovação do nome', valor: traduzir(STATUS_NOME, saude.statusNome) },
    { rotulo: 'Qualidade', valor: nomeQualidadeWhatsappMeta(saude.qualidade) },
    { rotulo: 'Limite de mensagens', valor: traduzirLimiteMensagens(saude.limiteMensagens) },
    { rotulo: 'Código de verificação', valor: traduzir(STATUS_CODIGO, saude.statusCodigoVerificacao) },
    { rotulo: 'Verificação da empresa', valor: traduzir(VERIFICACAO_EMPRESA, saude.verificacaoEmpresa) },
    { rotulo: 'Revisão da conta', valor: traduzir(REVISAO_CONTA, saude.revisaoConta) },
    { rotulo: 'País da conta', valor: traduzir(PAISES, saude.paisConta) },
    { rotulo: 'Modo da conta', valor: traduzir(MODO_CONTA, saude.modoConta) }
  ];
}

export function validarEnderecoWebhook(endereco: string): string | null {
  const texto = endereco.trim();
  if (!texto) return 'Informe o endereço.';
  if (texto.length > TAMANHO_MAXIMO_ENDERECO_WEBHOOK) return 'Use no máximo 200 caracteres.';
  let url: URL;
  try { url = new URL(texto); } catch { return 'Endereço inválido.'; }
  if (url.protocol !== 'https:') return 'O endereço precisa começar com https://.';
  if (url.username || url.password) return 'Não use usuário e senha no endereço.';
  return null;
}
