import { Paginacao } from '../../../core/models';

export interface ProdutoImagemUploadResposta {
  id: number;
  url: string;
  indice: number;
}

export interface ProdutoImportarImagensCorrespondido {
  nomeArquivo: string;
  idProduto: number;
  codigoProduto: string;
  nomeProduto: string;
  indice: number;
  urlResultante?: string;
  erro?: string;
  produtoJaTinhaImagem?: boolean;
}

export interface ProdutoEstoqueHistoricoItem {
  id: number;
  saldoAnterior?: number;
  saldoNovo?: number;
  variacao?: number;
  origem?: string;
  registradoEm: string;
}

export interface ProdutoEstoqueResposta {
  estoqueAtual: number;
  minimo?: number;
  maximo?: number;
  historico: Paginacao<ProdutoEstoqueHistoricoItem>;
}

export interface AlterarProdutoEmMassaItem {
  codigo: string;
  marca?: string | null;
  quantidadePorCaixa?: string | null;
  site?: string | null;
  google?: string | null;
  facebook?: string | null;
  controle?: string | null;
}

export enum ResultadoDaLinha {
  Alterado = 1,
  SemMudanca = 2,
  ComErro = 3
}

export interface AlterarProdutoEmMassaItemResposta {
  codigo: string;
  resultado: ResultadoDaLinha;
  alteracoes: string[];
  erros: string[];
}

export interface LinhaDaPlanilhaEmMassa {
  codigo: string;
  nome: string;
  tipo: string;
  codigoDoPai?: string | null;
  marca?: string | null;
  quantidadePorCaixa?: number | null;
  site?: boolean | null;
  google?: boolean | null;
  facebook?: boolean | null;
  gtin?: string | null;
  categoria?: string | null;
  fornecedor?: string | null;
  codigoNoFornecedor?: string | null;
  estoque: number;
  vendidoEm90Dias: number;
  curvaAbc?: string | null;
  precoCusto?: number | null;
  preco?: number | null;
  temImagem: boolean;
}

export interface AlterarProdutosEmMassaResposta {
  itens: AlterarProdutoEmMassaItemResposta[];
}

export interface ImportarFornecedorEmMassaItem {
  codigo: string;
  codigoFornecedor: string;
  codigoNoFornecedor?: string | null;
}

export interface ImportarFornecedorEmMassaItemResposta {
  codigo: string;
  codigoFornecedor: string;
  sucesso: boolean;
  erro?: string;
}

export interface ImportarFornecedoresEmMassaResposta {
  itens: ImportarFornecedorEmMassaItemResposta[];
}

export interface ProdutoImportarImagensResposta {
  confirmado: boolean;
  correspondidos: ProdutoImportarImagensCorrespondido[];
  semCorrespondencia: string[];
}
