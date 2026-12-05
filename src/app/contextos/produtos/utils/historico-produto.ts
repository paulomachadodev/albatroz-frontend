import {
  AlteracaoHistoricoProduto, AreaHistoricoProduto, GrupoHistoricoProduto, OperacaoHistoricoProduto, RegistroHistoricoProduto
} from '../models/historico-produto.model';

export const VALOR_VAZIO = '—';
export const LIMITE_TEXTO_RESUMIDO = 120;

const ROTULOS_AREA: Record<AreaHistoricoProduto, string> = {
  [AreaHistoricoProduto.Complementos]: 'Complementos',
  [AreaHistoricoProduto.Web]: 'Web',
  [AreaHistoricoProduto.Fotos]: 'Fotos',
  [AreaHistoricoProduto.Fiscal]: 'Fiscal',
  [AreaHistoricoProduto.Fornecedores]: 'Fornecedores',
  [AreaHistoricoProduto.Marketplaces]: 'Marketplaces',
  [AreaHistoricoProduto.Situacao]: 'Situação',
  [AreaHistoricoProduto.AcaoEmMassa]: 'Ação em massa'
};

const FORMATO_ALIQUOTA = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 });

const SITUACOES: Record<string, string> = { A: 'Ativo', I: 'Inativo', E: 'Excluído' };

const FORMATO_DATA_HORA = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});

export interface ValorHistorico {
  texto: string;
  resumo: string | null;
  url: string | null;
}

export interface CampoHistorico {
  chave: string;
  rotulo: string;
  imagem: boolean;
  antes: ValorHistorico;
  depois: ValorHistorico;
}

export interface ItemHistorico {
  chave: string;
  titulo: string | null;
  arquivo: string | null;
  urlFoto: string | null;
  campos: CampoHistorico[];
}

export interface RegistroHistoricoExibido {
  id: number;
  quando: string;
  nomeUsuario: string;
  area: string;
  desfeito: boolean;
  itens: ItemHistorico[];
}

export function formatarDataHoraHistorico(valor: string): string {
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return VALOR_VAZIO;
  const partes = new Map(FORMATO_DATA_HORA.formatToParts(data).map(parte => [parte.type, parte.value]));
  return `${partes.get('day')}/${partes.get('month')}/${partes.get('year')} ${partes.get('hour')}:${partes.get('minute')}`;
}

function resumirTexto(texto: string): string | null {
  const caracteres = Array.from(texto);
  if (caracteres.length <= LIMITE_TEXTO_RESUMIDO) return null;
  return `${caracteres.slice(0, LIMITE_TEXTO_RESUMIDO).join('').trimEnd()}…`;
}

function nomeDoArquivo(url: string): string {
  return url.split('/').pop() || url;
}

function campoBooleano(campo: string): boolean {
  return campo.startsWith('disponivel_') || campo.startsWith('bloqueado_') || campo === 'principal' || campo === 'ativo';
}

function itensDaLista(valor: string): unknown[] | null {
  if (!valor.startsWith('[')) return null;
  try {
    const lido: unknown = JSON.parse(valor);
    return Array.isArray(lido) ? lido : null;
  } catch {
    return null;
  }
}

export function formatarValorHistorico(campo: string, valor: string | null): string {
  if (valor === null || valor.trim() === '') return VALOR_VAZIO;
  if (valor === 'true' || (valor === '1' && campoBooleano(campo))) return 'Sim';
  if (valor === 'false' || (valor === '0' && campoBooleano(campo))) return 'Não';
  if (campo === 'situacao') return SITUACOES[valor] ?? valor;
  if (campo.startsWith('trib_aliquota_') && Number.isFinite(Number(valor))) return FORMATO_ALIQUOTA.format(Number(valor));
  const lista = itensDaLista(valor);
  if (!lista) return valor;
  return lista.map(item => typeof item === 'object' ? JSON.stringify(item) : String(item)).join(', ') || VALOR_VAZIO;
}

function montarValor(campo: string, valor: string | null): ValorHistorico {
  if (campo === 'url') return { texto: VALOR_VAZIO, resumo: null, url: valor || null };
  const texto = formatarValorHistorico(campo, valor);
  return { texto, resumo: resumirTexto(texto), url: null };
}

function montarItem(alteracoes: AlteracaoHistoricoProduto[], chave: string): ItemHistorico {
  const { grupo } = alteracoes[0];
  const item = alteracoes.find(alteracao => alteracao.item)?.item ?? null;
  const foto = grupo === GrupoHistoricoProduto.Foto;
  const semCampos = { chave, urlFoto: null, arquivo: null, campos: [] };

  if (foto) {
    const url = alteracoes.find(alteracao => alteracao.campo === 'url');
    if (url && !url.antes && url.depois) return { ...semCampos, titulo: 'Foto incluída', urlFoto: url.depois };
    if (url && url.antes && !url.depois) return { ...semCampos, titulo: 'Foto removida', arquivo: item ?? nomeDoArquivo(url.antes) };
  }

  return {
    ...semCampos,
    titulo: [foto ? 'Foto' : null, item].filter(Boolean).join(' ') || null,
    campos: alteracoes.map(alteracao => ({
      chave: `${chave}:${alteracao.campo}`,
      rotulo: alteracao.rotulo || alteracao.campo,
      imagem: alteracao.campo === 'url',
      antes: montarValor(alteracao.campo, alteracao.antes),
      depois: montarValor(alteracao.campo, alteracao.depois)
    }))
  };
}

export function montarRegistroHistorico(registro: RegistroHistoricoProduto): RegistroHistoricoExibido {
  const porItem = new Map<string, AlteracaoHistoricoProduto[]>();
  for (const alteracao of registro.alteracoes) {
    const identificador = `${alteracao.grupo}:${alteracao.chave}`;
    porItem.set(identificador, [...(porItem.get(identificador) ?? []), alteracao]);
  }

  return {
    id: registro.id,
    quando: formatarDataHoraHistorico(registro.criadoEm),
    nomeUsuario: registro.nomeUsuario,
    area: ROTULOS_AREA[registro.area] ?? VALOR_VAZIO,
    desfeito: registro.operacao === OperacaoHistoricoProduto.Desfazer,
    itens: Array.from(porItem, ([identificador, alteracoes]) => montarItem(alteracoes, `${registro.id}:${identificador}`))
  };
}
