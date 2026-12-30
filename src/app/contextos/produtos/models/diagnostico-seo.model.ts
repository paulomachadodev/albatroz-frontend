import { Paginacao } from '../../../core/models';

export interface PendenciaSeoQuantidade {
  codigo: string;
  quantidade: number;
}

export interface ProdutoDiagnosticoSeo {
  id: number;
  codigo: string;
  nome: string;
  temGtinErpValido: boolean;
  pendencias: string[];
}

export interface DiagnosticoSeo {
  totalProdutos: number;
  semPendencias: number;
  comPendencias: number;
  pendencias: PendenciaSeoQuantidade[];
  produtos: Paginacao<ProdutoDiagnosticoSeo>;
}
