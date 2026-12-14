export const CANAL_COMENTARIO_INSTAGRAM = 1;
export const CANAL_DIRECT_INSTAGRAM = 2;
export const CANAL_COMENTARIO_FACEBOOK = 3;
export const CANAL_MESSENGER = 4;

export const OPCOES_CANAL: { valor: number; rotulo: string }[] = [
  { valor: CANAL_COMENTARIO_INSTAGRAM, rotulo: 'Instagram comentários' },
  { valor: CANAL_DIRECT_INSTAGRAM, rotulo: 'Instagram Direct' },
  { valor: CANAL_COMENTARIO_FACEBOOK, rotulo: 'Facebook comentários' },
  { valor: CANAL_MESSENGER, rotulo: 'Messenger' }
];

export function rotuloCanal(canal: number): string {
  return OPCOES_CANAL.find(o => o.valor === canal)?.rotulo ?? 'Canal';
}

export function ehCanalConversa(canal: number): boolean {
  return canal === CANAL_DIRECT_INSTAGRAM || canal === CANAL_MESSENGER;
}

export function ehCanalFacebook(canal: number): boolean {
  return canal === CANAL_COMENTARIO_FACEBOOK || canal === CANAL_MESSENGER;
}

export function nomeRedeCanal(canal: number): string {
  return ehCanalFacebook(canal) ? 'Facebook' : 'Instagram';
}

export function localConversaCanal(canal: number): string {
  return canal === CANAL_MESSENGER ? 'Messenger' : 'Direct do Instagram';
}

export enum SituacaoInteracao {
  Nova = 1,
  Rascunho = 2,
  Aprovada = 3,
  Respondida = 4,
  Ignorada = 5,
  PrecisaDePessoa = 6,
  Falhou = 7
}

export enum DestinoCompra {
  WhatsApp = 1,
  Site = 2,
  Alternar = 3,
  Ambos = 4
}

export const OPCOES_SITUACAO: { valor: SituacaoInteracao; rotulo: string }[] = [
  { valor: SituacaoInteracao.Nova, rotulo: 'Nova' },
  { valor: SituacaoInteracao.Rascunho, rotulo: 'Rascunho' },
  { valor: SituacaoInteracao.Aprovada, rotulo: 'Aprovada' },
  { valor: SituacaoInteracao.Respondida, rotulo: 'Respondida' },
  { valor: SituacaoInteracao.Ignorada, rotulo: 'Ignorada' },
  { valor: SituacaoInteracao.PrecisaDePessoa, rotulo: 'Precisa de pessoa' },
  { valor: SituacaoInteracao.Falhou, rotulo: 'Falhou' }
];

export const OPCOES_DESTINO_COMPRA: { valor: DestinoCompra; rotulo: string }[] = [
  { valor: DestinoCompra.WhatsApp, rotulo: 'WhatsApp' },
  { valor: DestinoCompra.Site, rotulo: 'Site' },
  { valor: DestinoCompra.Alternar, rotulo: 'Alternar a cada resposta' },
  { valor: DestinoCompra.Ambos, rotulo: 'Os dois' }
];

export const TOM_SITUACAO: Record<SituacaoInteracao, 'verde' | 'amarelo' | 'azul' | 'vermelho' | 'cinza'> = {
  [SituacaoInteracao.Nova]: 'azul',
  [SituacaoInteracao.Rascunho]: 'amarelo',
  [SituacaoInteracao.Aprovada]: 'azul',
  [SituacaoInteracao.Respondida]: 'verde',
  [SituacaoInteracao.Ignorada]: 'cinza',
  [SituacaoInteracao.PrecisaDePessoa]: 'amarelo',
  [SituacaoInteracao.Falhou]: 'vermelho'
};

const ROTULO_INTENCAO: Record<string, string> = {
  pergunta: 'Pergunta',
  elogio: 'Elogio',
  compra: 'Compra',
  reclamacao: 'Reclamação',
  ofensa: 'Ofensa',
  spam: 'Spam',
  atendente: 'Pediu para falar com uma pessoa',
  outro: 'Outro'
};

export function rotuloSituacao(situacao: number): string {
  return OPCOES_SITUACAO.find(o => o.valor === situacao)?.rotulo ?? 'Desconhecida';
}

export function rotuloIntencao(intencao: string | null | undefined): string {
  if (!intencao) return '';
  return ROTULO_INTENCAO[intencao.toLowerCase()] ?? intencao;
}

export interface RespostaSocialConfig {
  canal: number;
  ativo: boolean;
  publicarSemAprovacao: boolean;
  responderElogios: boolean;
  ocultarSpam: boolean;
  usarPrimeiroNome: boolean;
  usarEmojis: boolean;
  destinoCompra: number;
  bioComLink: boolean;
  telefoneCitado: string | null;
  siteCitado: string | null;
  telefoneEmpresa: string | null;
  siteEmpresa: string | null;
  horarioEmpresa: string | null;
  linkMapaEmpresa: string | null;
  esperaRespostaSeg: number;
  pausaHumanoMin: number;
  tamanhoMaximo: number;
  tom: string | null;
  assinatura: string | null;
  palavrasBloqueadas: string | null;
  instrucoes: string | null;
  desligadaEm: string | null;
  versao: string | null;
  existe: boolean;
}

export type RespostaSocialConfigRequisicao = Omit<RespostaSocialConfig, 'canal' | 'desligadaEm' | 'versao' | 'existe' | 'telefoneCitado' | 'siteCitado' | 'telefoneEmpresa' | 'siteEmpresa' | 'horarioEmpresa' | 'linkMapaEmpresa'> & { versaoEsperada: string | null };

export interface InteracaoSocial {
  id: number;
  canal: number;
  idExterno: string;
  nomeAutor: string | null;
  texto: string;
  recebidoEm: string;
  situacao: number;
  intencao: string | null;
  respostaTexto: string | null;
  respostaGeradaEm: string | null;
  respostaEnviadaEm: string | null;
  respostaAutomatica: boolean;
  motivoHumano: string | null;
  erroSanitizado: string | null;
  tentativas: number;
  atualizadoEm: string;
  conversaId: number | null;
  eco: boolean;
  idExternoAutor: string | null;
}

export interface FiltroInteracoes {
  situacao?: number;
  canal?: number;
}

export interface TesteRespostaRequisicao {
  canal: number;
  texto: string;
  nomeAutor?: string | null;
  legendaPublicacao?: string | null;
}

export interface TesteRespostaResultado {
  texto: string;
  intencao: string;
  precisaHumano: boolean;
  motivo: string | null;
  destinoUsado: number;
}

export interface PendentesContagem {
  total: number;
  rascunhos: number;
  precisaDePessoa: number;
}

export interface ConexaoRespostasSociais {
  conectada: boolean;
  nomeConta: string | null;
  usuarioInstagram: string | null;
  podeResponderComentarios: boolean;
  podeResponderMensagens: boolean;
  podeAssinarWebhook: boolean;
  escoposFaltando: string[];
  escoposFaltandoMensagens: string[];
  situacaoConexao: number | null;
  expiraEm: string | null;
  urlWebhook: string | null;
  tokenVerificacao: string | null;
  paginaSelecionada: boolean;
  nomePagina: string | null;
  podeResponderComentariosFacebook: boolean;
  escoposFaltandoComentariosFacebook: string[];
  podeResponderMessenger: boolean;
  escoposFaltandoMessenger: string[];
}

export interface AssinaturaWebhookResposta {
  sucesso: boolean;
  camposAssinados?: string[];
  camposNaoAssinados?: string[];
  parcial?: boolean;
  erro?: { codigo: string; mensagem: string };
}
