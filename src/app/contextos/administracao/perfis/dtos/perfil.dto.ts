export interface PerfilCriarRequisicao {
  nome: string;
  descricao?: string;
  idPerfilOrigem?: number;
}

export interface PerfilAtualizarRequisicao {
  nome: string;
  descricao?: string;
}

export interface AtribuirPermissoesRequisicao {
  permissaoIds: number[];
}
