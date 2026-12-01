export interface UsuarioCriarRequisicao {
  nome: string;
  email: string;
  perfilIds: number[];
  idVendedor?: number | null;
}

export interface VinculoUsuarioVendedor {
  idUsuario: number;
  idVendedor: number;
}

export interface UsuarioAtualizarRequisicao {
  nome: string;
  email: string;
  nomeUsuario?: string;
}

export interface AtribuirPerfisRequisicao {
  perfilIds: number[];
}
