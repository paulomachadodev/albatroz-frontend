export interface UsuarioCriarRequisicao {
  nome: string;
  email: string;
  perfilIds: number[];
}

export interface UsuarioAtualizarRequisicao {
  nome: string;
  email: string;
  nomeUsuario?: string;
}

export interface AtribuirPerfisRequisicao {
  perfilIds: number[];
}
