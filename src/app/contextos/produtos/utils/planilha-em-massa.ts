import { AlterarProdutoEmMassaItem, LinhaDaPlanilhaEmMassa } from '../dtos/produto-resposta.dto';

const COLUNA_CODIGO = 'Codigo';
const COLUNA_CONTROLE = 'Info: Controle (não alterar)';

const COLUNAS_EDITAVEIS = [
  { cabecalho: 'QuantidadePorCaixa', campo: 'quantidadePorCaixa', controle: 'caixa' },
  { cabecalho: 'Marca', campo: 'marca', controle: 'marca' },
  { cabecalho: 'Site', campo: 'site', controle: 'site' },
  { cabecalho: 'Google', campo: 'google', controle: 'google' },
  { cabecalho: 'Facebook', campo: 'facebook', controle: 'facebook' }
] as const;

export const LARGURAS_DA_PLANILHA = [12, 55, 20, 20, 8, 8, 10, 12, 14, 16, 40, 30, 20, 12, 16, 12, 12, 12, 14, 30];

export type LeituraDaPlanilha = { itens: AlterarProdutoEmMassaItem[] } | { erro: string };

const simOuNao = (valor?: boolean | null): string => (valor == null ? '' : valor ? 'Sim' : 'Não');

export function montarLinhasDaPlanilha(produtos: LinhaDaPlanilhaEmMassa[]): Record<string, string | number>[] {
  return produtos.map(produto => {
    const editaveis = {
      quantidadePorCaixa: produto.quantidadePorCaixa ?? '',
      marca: produto.marca ?? '',
      site: simOuNao(produto.site),
      google: simOuNao(produto.google),
      facebook: simOuNao(produto.facebook)
    };

    return {
      [COLUNA_CODIGO]: produto.codigo,
      'Info: Nome': produto.nome,
      ...Object.fromEntries(COLUNAS_EDITAVEIS.map(c => [c.cabecalho, editaveis[c.campo]])),
      'Info: Tipo': produto.tipo,
      'Info: Código do pai': produto.codigoDoPai ?? '',
      'Info: GTIN': produto.gtin ?? '',
      'Info: Categoria': produto.categoria ?? '',
      'Info: Fornecedor': produto.fornecedor ?? '',
      'Info: Código no fornecedor': produto.codigoNoFornecedor ?? '',
      'Info: Estoque': produto.estoque,
      'Info: Vendas 90 dias': produto.vendidoEm90Dias,
      'Info: Curva ABC': produto.curvaAbc ?? '',
      'Info: Custo': produto.precoCusto ?? '',
      'Info: Preço': produto.preco ?? '',
      'Info: Tem imagem': simOuNao(produto.temImagem),
      [COLUNA_CONTROLE]: JSON.stringify(Object.fromEntries(
        COLUNAS_EDITAVEIS.map(c => [c.controle, String(editaveis[c.campo])])))
    };
  });
}

export function lerPlanilhaEmMassa(tabela: unknown[][]): LeituraDaPlanilha {
  const [cabecalho = [], ...linhas] = tabela;
  const nomes = cabecalho.map(celula => String(celula ?? '').trim().toLowerCase());
  const posicao = (coluna: string) => nomes.indexOf(coluna.toLowerCase());

  if (posicao(COLUNA_CODIGO) < 0) {
    return { erro: 'A planilha não tem a coluna Codigo. Baixe a planilha por esta tela.' };
  }
  const presentes = COLUNAS_EDITAVEIS.filter(c => posicao(c.cabecalho) >= 0);
  if (presentes.length === 0) {
    return { erro: 'A planilha não tem nenhuma coluna que possa ser alterada. Baixe a planilha por esta tela.' };
  }

  const texto = (linha: unknown[], coluna: string): string | null => {
    const indice = posicao(coluna);
    return indice < 0 ? null : String(linha[indice] ?? '').trim() || null;
  };

  const itens = linhas
    .map(linha => ({
      codigo: texto(linha, COLUNA_CODIGO) ?? '',
      ...Object.fromEntries(presentes.map(c => [c.campo, texto(linha, c.cabecalho)])),
      controle: texto(linha, COLUNA_CONTROLE)
    }) as AlterarProdutoEmMassaItem)
    .filter(item => item.codigo.length > 0);

  return itens.length === 0 ? { erro: 'A planilha não tem nenhum produto.' } : { itens };
}

export function decodificarCsv(buffer: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder('windows-1252').decode(buffer);
  }
}

export function dividirEmBlocos<T>(itens: T[], tamanho: number): T[][] {
  return Array.from({ length: Math.ceil(itens.length / tamanho) },
    (_, indice) => itens.slice(indice * tamanho, (indice + 1) * tamanho));
}
