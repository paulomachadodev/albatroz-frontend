export interface LimitesLote {
  arquivos: number;
  bytes: number;
  bytesPorRequisicao: number;
}

export const ARQUIVOS_POR_LOTE = 50;

export const LIMITES_LOTE: LimitesLote = {
  arquivos: ARQUIVOS_POR_LOTE,
  bytes: 40 * 1024 * 1024,
  bytesPorRequisicao: 95 * 1024 * 1024
};

const PADRAO_NOME_ARQUIVO = /^(?<codigo>.+?)(?:_(?<indice>\d+))?(?:\s?\(\d+\))?\.(?<ext>[a-zA-Z0-9]+)$/;

interface ArquivoComIndice {
  arquivo: File;
  indice: number;
}

export function dividirEmLotes(
  arquivos: File[],
  produtoPorArquivo: ReadonlyMap<string, number> = new Map(),
  limites: LimitesLote = LIMITES_LOTE
): File[][] {
  const lotes: File[][] = [];
  let loteAtual: File[] = [];
  let tamanhoAtual = 0;

  for (const grupo of agruparPorProduto(arquivos, produtoPorArquivo).flatMap(g => repartirAcimaDaRequisicao(g, limites))) {
    const tamanhoGrupo = somarTamanhos(grupo);
    const naoCabe = loteAtual.length > 0 && (
      loteAtual.length + grupo.length > limites.arquivos || tamanhoAtual + tamanhoGrupo > limites.bytes
    );
    if (naoCabe) {
      lotes.push(loteAtual);
      loteAtual = [];
      tamanhoAtual = 0;
    }
    loteAtual.push(...grupo);
    tamanhoAtual += tamanhoGrupo;
  }

  if (loteAtual.length > 0) lotes.push(loteAtual);
  return lotes;
}

function agruparPorProduto(arquivos: File[], produtoPorArquivo: ReadonlyMap<string, number>): File[][] {
  const grupos = new Map<string, ArquivoComIndice[]>();

  for (const arquivo of arquivos) {
    const partes = PADRAO_NOME_ARQUIVO.exec(arquivo.name)?.groups;
    const idProduto = produtoPorArquivo.get(arquivo.name);
    const chave = idProduto !== undefined ? `produto:${idProduto}`
      : partes ? `codigo:${partes['codigo'].toUpperCase()}`
      : `arquivo:${arquivo.name}`;
    const grupo = grupos.get(chave) ?? [];
    grupo.push({ arquivo, indice: Number(partes?.['indice'] ?? 1) });
    grupos.set(chave, grupo);
  }

  return [...grupos.values()].map(grupo => grupo.sort((a, b) => a.indice - b.indice).map(item => item.arquivo));
}

function repartirAcimaDaRequisicao(grupo: File[], limites: LimitesLote): File[][] {
  if (somarTamanhos(grupo) <= limites.bytesPorRequisicao) return [grupo];

  const partes: File[][] = [[]];
  for (const arquivo of grupo) {
    const parte = partes[partes.length - 1];
    if (parte.length > 0 && somarTamanhos(parte) + arquivo.size > limites.bytesPorRequisicao) partes.push([arquivo]);
    else parte.push(arquivo);
  }
  return partes;
}

function somarTamanhos(arquivos: File[]): number {
  return arquivos.reduce((total, arquivo) => total + arquivo.size, 0);
}
