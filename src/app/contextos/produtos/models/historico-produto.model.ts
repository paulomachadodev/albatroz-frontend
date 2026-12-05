export enum AreaHistoricoProduto {
  Complementos = 1,
  Web = 2,
  Fotos = 3,
  Fiscal = 4,
  Fornecedores = 5,
  Marketplaces = 6,
  Situacao = 7,
  AcaoEmMassa = 8
}

export enum OperacaoHistoricoProduto {
  Alteracao = 1,
  Desfazer = 2
}

export enum GrupoHistoricoProduto {
  Produto = 1,
  Web = 2,
  Fiscal = 3,
  Fornecedor = 4,
  Foto = 5
}

export interface AlteracaoHistoricoProduto {
  grupo: GrupoHistoricoProduto;
  chave: number;
  item: string | null;
  campo: string;
  rotulo: string;
  antes: string | null;
  depois: string | null;
}

export interface RegistroHistoricoProduto {
  id: number;
  criadoEm: string;
  nomeUsuario: string;
  area: AreaHistoricoProduto;
  operacao: OperacaoHistoricoProduto;
  uidOperacao: string;
  alteracoes: AlteracaoHistoricoProduto[];
}
