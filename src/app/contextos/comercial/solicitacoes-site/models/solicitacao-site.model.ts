import { TomBadge } from '../../../administracao/configuracoes/pages/configuracoes-pagina/badge-estado';

export enum SituacaoSolicitacaoSite {
  Novo = 1,
  EmSeparacao = 2,
  Separado = 3,
  Atendido = 4,
  Expirado = 8,
  Cancelado = 9
}

export enum OrigemItemSolicitacaoSite {
  Lista = 1,
  Avulso = 2
}

export interface SolicitacaoSiteResumo {
  id: number;
  codigo: string;
  situacao: SituacaoSolicitacaoSite;
  nomeCliente: string;
  telefoneCliente: string | null;
  nomeLista: string | null;
  quantidadeItens: number;
  total: number;
  totalPix: number;
  entregaPorContaCliente: boolean;
  criadoEm: string;
  validoAte: string | null;
  nomeVendedor: string | null;
}

export interface SolicitacaoSiteItem {
  origem: OrigemItemSolicitacaoSite;
  categoria: string | null;
  codigo: string | null;
  descricao: string;
  descricaoOriginal: string | null;
  unidade: string | null;
  quantidade: number;
  precoUnitario: number;
  totalItem: number;
  urlImagem: string | null;
  semDesconto: boolean;
  trocado: boolean;
  pedeSugestao: boolean;
}

export interface SolicitacaoSiteHistorico {
  situacaoAnterior: SituacaoSolicitacaoSite | null;
  situacaoNova: SituacaoSolicitacaoSite;
  observacao: string | null;
  criadoEm: string;
}

export interface SolicitacaoSiteDetalhe {
  id: number;
  codigo: string;
  situacao: SituacaoSolicitacaoSite;
  nomeCliente: string;
  telefoneCliente: string | null;
  codigoClienteAsavix: number | null;
  codigoClienteTiny: string | null;
  idVendedor: number | null;
  nomeVendedor: string | null;
  querCpfNaNota: boolean;
  entregaPorContaCliente: boolean;
  enderecoEntrega: string | null;
  nomeLista: string | null;
  itensListaTotal: number;
  itensListaRetirados: number;
  perdeuDescontoParceira: boolean;
  total: number;
  totalPix: number;
  totalDinheiro: number;
  percentualPix: number;
  percentualDinheiro: number;
  observacaoCliente: string | null;
  observacaoEquipe: string | null;
  validoAte: string | null;
  criadoEm: string;
  itens: SolicitacaoSiteItem[];
  historico: SolicitacaoSiteHistorico[];
}

export interface VendedorSolicitacaoSite {
  id: number;
  nome: string;
}

export const SEM_VENDEDOR: VendedorSolicitacaoSite = { id: 0, nome: 'Sem vendedor' };

export interface FiltroSolicitacoesSite {
  situacoes?: SituacaoSolicitacaoSite[];
  busca?: string;
  de?: string;
  ate?: string;
}

export interface ContagemNovosSolicitacoesSite {
  total: number;
}

export interface OpcaoSituacaoSolicitacaoSite {
  valor: SituacaoSolicitacaoSite;
  rotulo: string;
}

export const OPCOES_SITUACAO_SOLICITACAO_SITE: OpcaoSituacaoSolicitacaoSite[] = [
  { valor: SituacaoSolicitacaoSite.Novo, rotulo: 'Novo' },
  { valor: SituacaoSolicitacaoSite.EmSeparacao, rotulo: 'Em separação' },
  { valor: SituacaoSolicitacaoSite.Separado, rotulo: 'Separado' },
  { valor: SituacaoSolicitacaoSite.Atendido, rotulo: 'Atendido' },
  { valor: SituacaoSolicitacaoSite.Expirado, rotulo: 'Expirado' },
  { valor: SituacaoSolicitacaoSite.Cancelado, rotulo: 'Cancelado' }
];

export const SITUACOES_ABERTAS_SOLICITACAO_SITE: SituacaoSolicitacaoSite[] = [
  SituacaoSolicitacaoSite.Novo,
  SituacaoSolicitacaoSite.EmSeparacao,
  SituacaoSolicitacaoSite.Separado
];

const TOM_SITUACAO: Record<SituacaoSolicitacaoSite, TomBadge> = {
  [SituacaoSolicitacaoSite.Novo]: 'azul',
  [SituacaoSolicitacaoSite.EmSeparacao]: 'amarelo',
  [SituacaoSolicitacaoSite.Separado]: 'amarelo',
  [SituacaoSolicitacaoSite.Atendido]: 'verde',
  [SituacaoSolicitacaoSite.Expirado]: 'cinza',
  [SituacaoSolicitacaoSite.Cancelado]: 'vermelho'
};

const PROXIMA_SITUACAO: Partial<Record<SituacaoSolicitacaoSite, { situacao: SituacaoSolicitacaoSite; rotulo: string }>> = {
  [SituacaoSolicitacaoSite.Novo]: { situacao: SituacaoSolicitacaoSite.EmSeparacao, rotulo: 'Iniciar separação' },
  [SituacaoSolicitacaoSite.EmSeparacao]: { situacao: SituacaoSolicitacaoSite.Separado, rotulo: 'Marcar como separado' },
  [SituacaoSolicitacaoSite.Separado]: { situacao: SituacaoSolicitacaoSite.Atendido, rotulo: 'Marcar como atendido' }
};

export function rotuloSituacaoSolicitacaoSite(situacao: SituacaoSolicitacaoSite | null | undefined): string {
  return OPCOES_SITUACAO_SOLICITACAO_SITE.find(opcao => opcao.valor === situacao)?.rotulo ?? '-';
}

export function tomSituacaoSolicitacaoSite(situacao: SituacaoSolicitacaoSite): TomBadge {
  return TOM_SITUACAO[situacao] ?? 'cinza';
}

export function proximaSituacaoSolicitacaoSite(situacao: SituacaoSolicitacaoSite) {
  return PROXIMA_SITUACAO[situacao] ?? null;
}

export function solicitacaoSiteAberta(situacao: SituacaoSolicitacaoSite): boolean {
  return SITUACOES_ABERTAS_SOLICITACAO_SITE.includes(situacao);
}

export interface ModeloAvisoSeparadoWhatsapp {
  podeEnviar: boolean;
  motivo: string | null;
  telefone: string;
  mensagem: string;
}

export interface EnvioAvisoSeparadoWhatsapp {
  telefone: string;
  mensagem: string;
}
